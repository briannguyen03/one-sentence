---
title: A synth with no keys
line: Play it by moving your hand in front of a webcam.
made: JavaScript, ml5.js, Tone.js, p5.js
when: December 2025
repo: Synth-Visn
draft: true
---

Hold up your left hand and open your thumb and finger, and it plays. Move sideways to change the pitch, and up or down to change the volume. Pinch to stop.

It runs in a browser tab. There's nothing to install and nothing to hold.

## How it works

A hand-tracking model finds 21 points on your hand in each frame of video. I only need two of them, the tips of the thumb and index finger.

- **The gap between them** is the switch. More than 30 pixels apart is on.
- **The point halfway between them** is the instrument. Left to right covers 100 to 1000 Hz, and bottom to top is silent to full volume.

```
const freq = x * 900 + 100;
synth.frequency.setTargetAtTime(freq, Tone.now(), 0.05);
gainNode.gain.rampTo(y, 0.05);
```

The `0.05` matters. Video arrives in steps, and setting the pitch directly would make it jump on every frame. Gliding to each new value over a twentieth of a second is what makes it sound like one moving note.

You can also pick a sine, square, triangle or sawtooth wave, and an oscilloscope draws the sound as you make it.

## What's rough

- It plays one note at a time.
- Pitch is spread evenly in hertz, but we hear it in ratios. So the low notes are squeezed into one side, and the top half of the range is less than an octave.
- The 30-pixel pinch depends on how close you sit. Measuring it against the size of the hand would fix that.

## Next

Chords, arpeggios that follow how fast you move, and presets.
