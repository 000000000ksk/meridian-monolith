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
        pluck: Float
    ) -> Unit
) {
    private var visualizer: Visualizer? = null
    private var peakBass = 0.22f
    private var peakMid = 0.20f
    private var peakTreble = 0.14f
    private var peakVocal = 0.18f
    private var bassAvg = 0.08f
    private var snareAvg = 0.08f
    private var prevVocal = 0.0f
    private var sustainEnv = 0.0f
    private var prevEnergy = 0.0f
    private var reverbEnv = 0.0f
    private var prevMags = FloatArray(128)
    @Volatile private var waveRmsAvg = 0.04f
    @Volatile private var wavePluck = 0.0f
    private var lastEmitMs = 0L

    fun start(): Boolean {
        if (visualizer != null) return true
        return try {
            val viz = Visualizer(0)
            val range = Visualizer.getCaptureSizeRange()
            // Phase 3.16: 512-sample capture halves FFT window latency while preserving musical resolution
            val captureSize = min(512, range[1]).coerceAtLeast(range[0])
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
        val n = waveform.size
        for (i in 0 until n) {
            val s = ((waveform[i].toInt() and 0xFF) - 128) / 128.0f
            val a = abs(s)
            if (a > peak) peak = a
            sumSq += s * s
        }
        val rms = sqrt(sumSq / n).toFloat()
        val delta = rms - waveRmsAvg
        waveRmsAvg = waveRmsAvg * 0.82f + rms * 0.18f
        // Instant time-domain transient detector (captures acoustic guitar plucks & piano hammers in milliseconds)
        val transient = if (delta > 0.014f) min(1.0f, delta * 9.5f + peak * 0.28f) else 0f
        wavePluck = max(wavePluck * 0.72f, transient)
    }

    private fun processFft(fft: ByteArray, sampleRateHz: Double) {
        val now = System.currentTimeMillis()
        if (now - lastEmitMs < 15L) return
        lastEmitMs = now

        val bins = fft.size / 2
        val binHz = if (sampleRateHz > 0) sampleRateHz / fft.size.toDouble() else 86.0

        fun avgBand(loHz: Double, hiHz: Double): Float {
            val b0 = max(1, (loHz / binHz).toInt())
            val b1 = min(bins - 1, (hiHz / binHz).toInt())
            if (b1 < b0) return 0f
            var sum = 0.0
            var cnt = 0
            for (i in b0..b1) {
                val re = fft[i * 2].toDouble()
                val im = fft[i * 2 + 1].toDouble()
                val mag = hypot(re, im) / 128.0
                sum += mag
                cnt++
            }
            return if (cnt > 0) (sum / cnt).toFloat() else 0f
        }

        val rawBass = avgBand(20.0, 160.0)
        val rawMid = avgBand(160.0, 2200.0)
        val rawTreble = avgBand(2200.0, 12000.0)
        val rawVocal = avgBand(350.0, 2800.0)

        peakBass = max(rawBass, max(peakBass * 0.9965f, 0.20f))
        peakMid = max(rawMid, max(peakMid * 0.9965f, 0.18f))
        peakTreble = max(rawTreble, max(peakTreble * 0.9965f, 0.14f))
        peakVocal = max(rawVocal, max(peakVocal * 0.9965f, 0.16f))

        val nBass = min(1.0f, rawBass / peakBass)
        val nMid = min(1.0f, rawMid / peakMid)
        val nTreble = min(1.0f, rawTreble / peakTreble)
        val nVocal = min(1.0f, rawVocal / peakVocal)

        bassAvg = bassAvg * 0.84f + nBass * 0.16f
        val snareNow = nMid * 0.65f + nTreble * 0.50f
        snareAvg = snareAvg * 0.84f + snareNow * 0.16f

        val kickDelta = nBass - bassAvg
        val snareDelta = snareNow - snareAvg
        val kickOnset = if (kickDelta > 0.11f) min(1.0f, kickDelta * 3.0f) else 0f
        val snareOnset = if (snareDelta > 0.11f) min(1.0f, snareDelta * 2.8f) else 0f
        val onset = max(kickOnset, snareOnset)

        val vocalFlux = abs(nVocal - prevVocal)
        prevVocal = prevVocal * 0.60f + nVocal * 0.40f
        val isSustained = nVocal > 0.16f && vocalFlux < 0.15f && onset < 0.36f
        sustainEnv = if (isSustained) {
            min(1.0f, sustainEnv + (nVocal - 0.10f) * 0.24f)
        } else {
            max(0.0f, sustainEnv * if (nVocal < 0.10f) 0.82f else 0.93f)
        }

        var wLogSum = 0.0
        var wSum = 0.0
        var geoLogSum = 0.0
        var arithSum = 0.0
        var flatCount = 0
        var posFlux = 0.0
        val pEnd = min(bins - 1, (8000.0 / binHz).toInt())
        val fStart = max(2, (120.0 / binHz).toInt())
        val fEnd = min(bins - 1, (5800.0 / binHz).toInt())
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
            if (diff > 0.0) posFlux += diff
            prevMags[i] = (prevMags[i] * 0.50f + mag.toFloat() * 0.50f)

            if (i in fStart..fEnd) {
                val pwr = e + 1e-6
                geoLogSum += ln(pwr)
                arithSum += pwr
                flatCount++
            }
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

        val energyNow = nBass * 0.42f + nMid * 0.38f + nTreble * 0.20f
        val isGentleTail = energyNow > 0.04f && energyNow <= prevEnergy * 1.03f && tonality > 0.42f && onset < 0.26f
        reverbEnv = if (isGentleTail || (sustainEnv > 0.24f && tonality > 0.46f)) {
            min(1.0f, reverbEnv + 0.11f * tonality)
        } else {
            max(0.0f, reverbEnv * if (energyNow < 0.03f) 0.90f else 0.965f)
        }
        prevEnergy = prevEnergy * 0.70f + energyNow * 0.30f

        val pluckNow = max(wavePluck, min(1.0f, attackSlope * 0.85f + snareOnset * 0.55f))
        wavePluck *= 0.68f

        onBands(nBass, nMid, nTreble, onset, pitch, nVocal, sustainEnv, tonality, attackSlope, reverbEnv, pluckNow)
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
