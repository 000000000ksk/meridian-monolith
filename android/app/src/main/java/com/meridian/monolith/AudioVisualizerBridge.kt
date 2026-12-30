package com.meridian.monolith

import android.media.audiofx.Visualizer
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min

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
        reverbTail: Float
    ) -> Unit
) {
    private var visualizer: Visualizer? = null
    private var peakBass = 0.28f
    private var peakMid = 0.26f
    private var peakTreble = 0.20f
    private var peakVocal = 0.24f
    private var bassAvg = 0.10f
    private var snareAvg = 0.10f
    private var prevVocal = 0.0f
    private var sustainEnv = 0.0f
    private var prevEnergy = 0.0f
    private var reverbEnv = 0.0f
    private var prevMags = FloatArray(128)
    private var lastEmitMs = 0L

    fun start(): Boolean {
        if (visualizer != null) return true
        return try {
            val viz = Visualizer(0)
            val range = Visualizer.getCaptureSizeRange()
            val captureSize = min(1024, range[1]).coerceAtLeast(range[0])
            viz.captureSize = captureSize
            val rate = min(Visualizer.getMaxCaptureRate(), 30000)
            viz.setDataCaptureListener(
                object : Visualizer.OnDataCaptureListener {
                    override fun onWaveFormDataCapture(v: Visualizer?, waveform: ByteArray?, samplingRate: Int) {}

                    override fun onFftDataCapture(v: Visualizer?, fft: ByteArray?, samplingRate: Int) {
                        if (fft == null || fft.size < 8) return
                        processFft(fft, samplingRate / 1000.0)
                    }
                },
                rate,
                false,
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

    private fun processFft(fft: ByteArray, sampleRateHz: Double) {
        val bins = fft.size / 2
        val binHz = if (sampleRateHz > 0) sampleRateHz / fft.size.toDouble() else 43.0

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

        peakBass = max(rawBass, max(peakBass * 0.9965f, 0.24f))
        peakMid = max(rawMid, max(peakMid * 0.9965f, 0.22f))
        peakTreble = max(rawTreble, max(peakTreble * 0.9965f, 0.16f))
        peakVocal = max(rawVocal, max(peakVocal * 0.9965f, 0.20f))

        val nBass = min(1.0f, rawBass / peakBass)
        val nMid = min(1.0f, rawMid / peakMid)
        val nTreble = min(1.0f, rawTreble / peakTreble)
        val nVocal = min(1.0f, rawVocal / peakVocal)

        bassAvg = bassAvg * 0.86f + nBass * 0.14f
        val snareNow = nMid * 0.65f + nTreble * 0.50f
        snareAvg = snareAvg * 0.86f + snareNow * 0.14f

        val kickDelta = nBass - bassAvg
        val snareDelta = snareNow - snareAvg
        val kickOnset = if (kickDelta > 0.14f) min(1.0f, kickDelta * 2.8f) else 0f
        val snareOnset = if (snareDelta > 0.15f) min(1.0f, snareDelta * 2.5f) else 0f
        val onset = max(kickOnset, snareOnset)

        // Vocal / Melody Sustain (Legato)
        val vocalFlux = abs(nVocal - prevVocal)
        prevVocal = prevVocal * 0.65f + nVocal * 0.35f
        val isSustained = nVocal > 0.20f && vocalFlux < 0.15f && onset < 0.36f
        sustainEnv = if (isSustained) {
            min(1.0f, sustainEnv + (nVocal - 0.14f) * 0.16f)
        } else {
            max(0.0f, sustainEnv * if (nVocal < 0.12f) 0.80f else 0.91f)
        }

        // Steady-state 40ms throttle, bypassed immediately (>=16ms) on crisp transients
        val now = System.currentTimeMillis()
        val elapsed = now - lastEmitMs
        val isSharpHit = onset >= 0.30f
        if ((!isSharpHit && elapsed < 40L) || (isSharpHit && elapsed < 16L)) return
        lastEmitMs = now

        // Real-time Log Spectral Centroid + Spectral Flatness (Tonality) + Positive Spectral Flux (Attack Slope)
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
            prevMags[i] = (prevMags[i] * 0.55f + mag.toFloat() * 0.45f)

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

        val tonality = if (flatCount > 4 && arithSum > 1e-4) {
            val flatness = exp(geoLogSum / flatCount) / (arithSum / flatCount)
            (1.0 - flatness.coerceIn(0.0, 1.0)).toFloat().coerceIn(0f, 1f)
        } else 0.5f

        val attackSlope = (posFlux / max(6.0, pEnd * 0.065)).toFloat().coerceIn(0f, 1f)

        // Harmonic Decay / Reverb Tail: rises during gentle tonal decay or resonant sustain
        val energyNow = nBass * 0.42f + nMid * 0.38f + nTreble * 0.20f
        val isGentleTail = energyNow > 0.05f && energyNow <= prevEnergy * 1.02f && tonality > 0.44f && onset < 0.26f
        reverbEnv = if (isGentleTail || (sustainEnv > 0.28f && tonality > 0.48f)) {
            min(1.0f, reverbEnv + 0.075f * tonality)
        } else {
            max(0.0f, reverbEnv * if (energyNow < 0.04f) 0.90f else 0.965f)
        }
        prevEnergy = prevEnergy * 0.72f + energyNow * 0.28f

        onBands(nBass, nMid, nTreble, onset, pitch, nVocal, sustainEnv, tonality, attackSlope, reverbEnv)
    }

    fun stop() {
        try {
            visualizer?.enabled = false
            visualizer?.release()
        } catch (_: Throwable) {
        }
        visualizer = null
    }
}
