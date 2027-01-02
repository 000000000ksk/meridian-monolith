package com.meridian.monolith

import android.media.audiofx.Visualizer
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

class AudioVisualizerBridge(
    private val onBands: (
        bass: Float,
        mid: Float,
        treble: Float,
        onset: Float,
        pitch: Float,
        vocal: Float,
        sustain: Float,
        tonality: Float,
        attackSlope: Float,
        reverbTail: Float,
        pluck: Float,
        kickHit: Float,
        snareHit: Float,
        lowBass: Float,
        crest: Float,
        zcr: Float,
        rolloff: Float,
        chromaFlux: Float,
        harmonicTension: Float
    ) -> Unit
) {
    private var visualizer: Visualizer? = null
    private var peakBass = 0.20f
    private var peakLowBass = 0.18f
    private var peakMid = 0.18f
    private var peakTreble = 0.14f
    private var peakVocal = 0.16f
    private var kickFluxAvg = 0.025f
    private var snareFluxAvg = 0.025f
    private var prevVocal = 0.0f
    private var sustainEnv = 0.0f
    private val chromaAvg = DoubleArray(12)
    private var chromaInit = false
    private var prevEnergy = 0.0f
    private var reverbEnv = 0.0f
    private var prevMags = FloatArray(256)
    @Volatile private var waveRmsAvg = 0.04f
    @Volatile private var wavePluck = 0.0f
    @Volatile private var waveCrest = 0.35f
    @Volatile private var waveZcr = 0.20f
    private var lastEmitMs = 0L

    fun start(): Boolean {
        if (visualizer != null) return true
        return try {
            val viz = Visualizer(0)
            val range = Visualizer.getCaptureSizeRange()
            val captureSize = min(1024, range[1]).coerceAtLeast(range[0])
            viz.captureSize = captureSize
            val rate = min(Visualizer.getMaxCaptureRate(), 60000)
            viz.setDataCaptureListener(
                object : Visualizer.OnDataCaptureListener {
                    override fun onWaveFormDataCapture(v: Visualizer?, waveform: ByteArray?, samplingRate: Int) {
                        if (waveform == null || waveform.isEmpty()) return
                        processWaveform(waveform)
                    }

                    override fun onFftDataCapture(v: Visualizer?, fft: ByteArray?, samplingRate: Int) {
                        if (fft == null || fft.size < 8) return
                        processFft(fft, samplingRate / 1000.0)
                    }
                },
                rate,
                true,
                true
            )
            viz.enabled = true
            visualizer = viz
            true
        } catch (_: Throwable) {
            stop()
            false
        }
    }

    private fun processWaveform(waveform: ByteArray) {
        var sumSq = 0.0
        var peak = 0f
        var crossings = 0
        var prevS = 0f
        val n = waveform.size
        for (i in 0 until n) {
            val s = ((waveform[i].toInt() and 0xFF) - 128) / 128.0f
            val a = abs(s)
            if (a > peak) peak = a
            sumSq += s * s
            if (i > 0 && ((s >= 0f && prevS < 0f) || (s < 0f && prevS >= 0f))) crossings++
            prevS = s
        }
        val rms = sqrt(sumSq / n).toFloat()
        val delta = rms - waveRmsAvg
        waveRmsAvg = waveRmsAvg * 0.80f + rms * 0.20f
        val transient = if (delta > 0.012f) min(1.0f, delta * 10.5f + peak * 0.28f) else 0f
        wavePluck = max(wavePluck * 0.70f, transient)
        val crestNow = if (rms > 0.015f) (((peak / rms) - 1.25f) / 3.1f).coerceIn(0f, 1f) else 0.25f
        waveCrest = waveCrest * 0.72f + crestNow * 0.28f
        val zcrNow = if (n > 1) ((crossings.toFloat() / n.toFloat()) / 0.34f).coerceIn(0f, 1f) else 0f
        waveZcr = waveZcr * 0.70f + zcrNow * 0.30f
    }

    private fun processFft(fft: ByteArray, sampleRateHz: Double) {
        val now = System.currentTimeMillis()
        if (now - lastEmitMs < 15L) return
        lastEmitMs = now

        val bins = fft.size / 2
        val binHz = if (sampleRateHz > 0) sampleRateHz / fft.size.toDouble() else 86.0

        // Phase 3.20: Fletcher-Munson equal-loudness weighting + Weber-Fechner log loudness
        fun earWeight(hz: Double): Double = when {
            hz < 105.0 -> 1.28   // Sub-bass physical punch (40-105Hz)
            hz < 320.0 -> 0.78   // Trim low-mid boxiness/mud
            hz < 900.0 -> 1.05   // Body & cello warmth
            hz < 4200.0 -> 1.42  // Human ear peak sensitivity (violin, vocal, snare crack)
            else -> 1.15         // Brilliance & harmonic air
        }

        fun logLoud(x: Float): Float = (ln(1.0 + max(0f, x).toDouble() * 6.8) / ln(7.8)).toFloat().coerceIn(0f, 1f)

        fun avgBand(loHz: Double, hiHz: Double): Float {
            val b0 = max(1, (loHz / binHz).toInt())
            val b1 = min(bins - 1, (hiHz / binHz).toInt())
            if (b1 < b0) return 0f
            var sum = 0.0
            var wTotal = 0.0
            for (i in b0..b1) {
                val re = fft[i * 2].toDouble()
                val im = fft[i * 2 + 1].toDouble()
                val hz = i * binHz
                val w = earWeight(hz)
                val mag = hypot(re, im) / 128.0
                sum += mag * w
                wTotal += w
            }
            return if (wTotal > 0.0) (sum / wTotal).toFloat() else 0f
        }

        // Phase 3.42: Dual Bass Split (Sub-Bass 35-105Hz + Low-Bass Groove 105-260Hz) + Mid + Air Treble
        val rawBass = avgBand(35.0, 105.0)
        val rawLowBass = avgBand(105.0, 260.0)
        val rawMid = avgBand(260.0, 3400.0)
        val rawTreble = avgBand(3400.0, 12000.0)
        val rawVocal = avgBand(420.0, 3200.0)

        peakBass = max(rawBass, max(peakBass * 0.9960f, 0.15f))
        peakLowBass = max(rawLowBass, max(peakLowBass * 0.9960f, 0.14f))
        peakMid = max(rawMid, max(peakMid * 0.9960f, 0.14f))
        peakTreble = max(rawTreble, max(peakTreble * 0.9960f, 0.10f))
        peakVocal = max(rawVocal, max(peakVocal * 0.9960f, 0.14f))

        val nBass = logLoud(min(1.0f, rawBass / peakBass))
        val nLowBass = logLoud(min(1.0f, rawLowBass / peakLowBass))
        val nMid = logLoud(min(1.0f, rawMid / peakMid))
        val nTreble = logLoud(min(1.0f, rawTreble / peakTreble))
        val nVocal = logLoud(min(1.0f, rawVocal / peakVocal))

        var wLogSum = 0.0
        var wSum = 0.0
        var geoLogSum = 0.0
        var arithSum = 0.0
        var flatCount = 0
        var posFlux = 0.0
        var kickFlux = 0.0
        var kickCnt = 0
        var snareFlux = 0.0
        var snareCnt = 0

        val pEnd = min(bins - 1, (8000.0 / binHz).toInt())
        val fStart = max(2, (120.0 / binHz).toInt())
        val fEnd = min(bins - 1, (5800.0 / binHz).toInt())
        val kEnd = max(2, min(bins - 1, (125.0 / binHz).toInt()))
        val sStart = max(3, (1100.0 / binHz).toInt())
        val sEnd = min(bins - 1, (6200.0 / binHz).toInt())
        if (prevMags.size <= pEnd) prevMags = FloatArray(pEnd + 1)

        for (i in 1..pEnd) {
            val re = fft[i * 2].toDouble()
            val im = fft[i * 2 + 1].toDouble()
            val mag = hypot(re, im) / 128.0
            val e = mag * mag
            val hz = max(40.0, i * binHz)
            wLogSum += ln(hz) * e
            wSum += e

            val diff = mag - prevMags[i].toDouble()
            if (diff > 0.0) {
                posFlux += diff
                if (i <= kEnd) kickFlux += diff
                if (i in sStart..sEnd) snareFlux += diff
            }
            if (i <= kEnd) kickCnt++
            if (i in sStart..sEnd) snareCnt++
            prevMags[i] = (prevMags[i] * 0.42f + mag.toFloat() * 0.58f)

            if (i in fStart..fEnd) {
                val pwr = e + 1e-6
                geoLogSum += ln(pwr)
                arithSum += pwr
                flatCount++
            }
        }

        // Phase 3.17: Adaptive Sub-Band Positive Flux Beat Detector (cuts through compressed wall-of-sound tracks)
        val kNorm = if (kickCnt > 0) (kickFlux / kickCnt).toFloat() else 0f
        val sNorm = if (snareCnt > 0) (snareFlux / snareCnt).toFloat() else 0f
        kickFluxAvg = max(0.008f, kickFluxAvg * 0.86f + kNorm * 0.14f)
        snareFluxAvg = max(0.006f, snareFluxAvg * 0.86f + sNorm * 0.14f)

        val kickRatio = kNorm / kickFluxAvg
        val snareRatio = sNorm / snareFluxAvg
        val kickHit = if (kickRatio > 1.22f && nBass > 0.12f) {
            min(1.0f, (kickRatio - 1.15f) * 1.15f * (0.45f + nBass * 0.65f))
        } else 0f
        val snareHit = if (snareRatio > 1.20f && (nMid + nTreble) > 0.16f) {
            min(1.0f, (snareRatio - 1.12f) * 1.10f * (0.45f + nMid * 0.40f + nTreble * 0.40f))
        } else 0f
        val onset = max(kickHit, snareHit)

        val vocalFlux = abs(nVocal - prevVocal)
        prevVocal = prevVocal * 0.60f + nVocal * 0.40f
        val isSustained = nVocal > 0.16f && vocalFlux < 0.15f && onset < 0.36f
        sustainEnv = if (isSustained) {
            min(1.0f, sustainEnv + (nVocal - 0.10f) * 0.24f)
        } else {
            max(0.0f, sustainEnv * if (nVocal < 0.10f) 0.82f else 0.93f)
        }

        val pitch = if (wSum > 1e-5) {
            val logC = wLogSum / wSum
            ((logC - ln(80.0)) / (ln(5400.0) - ln(80.0))).toFloat().coerceIn(0f, 1f)
        } else 0.5f

        val tonality = if (flatCount > 3 && arithSum > 1e-4) {
            val flatness = exp(geoLogSum / flatCount) / (arithSum / flatCount)
            (1.0 - flatness.coerceIn(0.0, 1.0)).toFloat().coerceIn(0f, 1f)
        } else 0.5f

        val attackSlope = (posFlux / max(4.0, pEnd * 0.060)).toFloat().coerceIn(0f, 1f)

        val energyNow = nBass * 0.34f + nMid * 0.44f + nTreble * 0.22f
        val isGentleTail = energyNow > 0.04f && energyNow <= prevEnergy * 1.03f && tonality > 0.42f && onset < 0.26f
        reverbEnv = if (isGentleTail || (sustainEnv > 0.24f && tonality > 0.46f)) {
            min(1.0f, reverbEnv + 0.11f * tonality)
        } else {
            max(0.0f, reverbEnv * if (energyNow < 0.03f) 0.90f else 0.965f)
        }
        prevEnergy = prevEnergy * 0.70f + energyNow * 0.30f

        // Spectral Rolloff (85% cumulative energy boundary)
        var rolloff = 0.5f
        if (wSum > 1e-5) {
            val target85 = wSum * 0.85
            var accE = 0.0
            var rollHz = 2400.0
            for (i in 1..pEnd) {
                val re = fft[i * 2].toDouble()
                val im = fft[i * 2 + 1].toDouble()
                val mag = hypot(re, im) / 128.0
                accE += mag * mag
                if (accE >= target85) {
                    rollHz = max(120.0, i * binHz)
                    break
                }
            }
            rolloff = ((ln(rollHz) - ln(200.0)) / (ln(7600.0) - ln(200.0))).toFloat().coerceIn(0f, 1f)
        }

        // Phase 3.47: 12-Semitone Chroma Vector -> Chord Transition (chromaFlux) & Harmonic Tension
        val chroma = DoubleArray(12)
        for (i in 1..pEnd) {
            val hz = i * binHz
            if (hz < 80.0 || hz > 2600.0) continue
            val re = fft[i * 2].toDouble()
            val im = fft[i * 2 + 1].toDouble()
            val mag = hypot(re, im) / 128.0
            val semi = kotlin.math.floor(12.0 * (ln(hz / 440.0) / 0.69314718056) + 69.5).toInt()
            val pc = ((semi % 12) + 12) % 12
            chroma[pc] += mag * mag
        }
        var cNormSq = 0.0
        for (k in 0..11) cNormSq += chroma[k] * chroma[k]
        var chromaFlux = 0.0f
        var harmonicTension = 0.0f
        if (cNormSq > 1e-7) {
            val invN = 1.0 / kotlin.math.sqrt(cNormSq)
            for (k in 0..11) chroma[k] *= invN
            if (!chromaInit) {
                for (k in 0..11) chromaAvg[k] = chroma[k]
                chromaInit = true
            } else {
                var dot = 0.0
                var avgSq = 0.0
                for (k in 0..11) {
                    dot += chroma[k] * chromaAvg[k]
                    avgSq += chromaAvg[k] * chromaAvg[k]
                }
                val cosSim = if (avgSq > 1e-7) (dot / kotlin.math.sqrt(avgSq)).coerceIn(0.0, 1.0) else 1.0
                chromaFlux = ((1.0 - cosSim) * 2.2).toFloat().coerceIn(0f, 1f)
                for (k in 0..11) chromaAvg[k] = chromaAvg[k] * 0.88 + chroma[k] * 0.12
            }
            var tensRaw = 0.0
            for (k in 0..11) {
                tensRaw += chroma[k] * chroma[(k + 1) % 12] * 1.35 + chroma[k] * chroma[(k + 6) % 12] * 0.95
            }
            harmonicTension = (tensRaw * 2.2).toFloat().coerceIn(0f, 1f)
        }

        val pluckNow = max(wavePluck, min(1.0f, attackSlope * 0.85f + snareHit * 0.65f))
        wavePluck *= 0.68f

        onBands(nBass, nMid, nTreble, onset, pitch, nVocal, sustainEnv, tonality, attackSlope, reverbEnv, pluckNow, kickHit, snareHit, nLowBass, waveCrest, waveZcr, rolloff, chromaFlux, harmonicTension)
    }

    fun stop() {
        try {
            visualizer?.enabled = false
            visualizer?.release()
        } catch (_: Throwable) {
        }
        visualizer = null
        wavePluck = 0.0f
    }
}
