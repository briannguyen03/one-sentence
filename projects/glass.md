---
title: A voice for Google Glass
line: We have Meta glasses at home.
made: Java, Python, FastAPI, whisper.cpp, Piper, Raspberry Pi 5
when: December 2026
draft: false
---

I remember watching one of those WatchMojo top ten tech videos as a kid and seeing the Google Glass for the first time. It felt like the future was just on the horizon, and all I needed was $1,500 USD to reach it.

It sat in the back of my mind for a while, until this year. While browsing eBay, I found someone selling a lot of still-in-box Google Glass Explorer Editions for $95 USD a pair. So, like a normal person, I bought one immediately, without much of a plan for what I was going to use it for.

The Google Glass "Explorer Edition" was released in 2013, so it's not exactly cutting edge. Google dropped support for it in 2020, so none of what made it actually usable works out of the box.

But even in its useless state, having it on my desk was enough.

I did try my hand at making some apps for it, with limited success. It runs Android 4.4, so there are a few quirks when it comes to developing "glassware".

I got a speedometer working, and a video feed from the Glass to my computer over LAN. It ran at 10 fps, and was so delayed it was useless.

For the next 6 months, my Google Glass was a museum piece. I was like those billionaires who buy extremely expensive, limited edition cars just to have them sit in a garage collecting dust.

One night, while I was building a separate project, a physical interface for my Hermes agent, I figured: why not use the Glass as my prime interface?

Traditionally, human-agent interaction has been a simple microphone and speaker setup. Think Alexa or Google Home. The fancier ones have screens that can display information and media.

The Glass has a microphone, a bone-conducting speaker, and a display right in front of my eye.

So, like a modern dev, I set Claude on it.

## What it does

- **Tap and talk.** It sends the question after a second and a half of silence.
- **Two-finger tap** takes a photo first, so I can ask about what I'm looking at.
- **Wake word.** I say my agent's name, like with Siri, and it listens without a tap.
- **Swipe** through the chat, pictures, charts, the weather, or a live view of a terminal.

![The Glass display with the weather: 4 degrees and cloudy in Vancouver](/img/glass-weather.webp "The weather, one swipe away.")

![The Glass display with a bar chart of Victoria's average daily highs, January to June](/img/glass-chart.webp "A chart I asked for.")

## Watching Claude work

I can hand Claude Code a job from the Glass, then swipe over and watch what it's doing.

![The Glass display. The question asks Claude to look at face-engine, and the answer is: I'll let you know when it's ready.](/img/glass-ask.webp "I ask Hermes, and Hermes hands the job to Claude Code.")

![The Glass display listing the files Claude Code is reading](/img/glass-claude.webp "Claude Code reading my shader, live.")

## How it fits together

```
Glass app ── encrypted ──> gate ──> relay on the Pi
                                    ├─ whisper.cpp    speech to text
                                    ├─ the agent      thinks, uses tools
                                    ├─ Piper          text to speech
                                    └─ image sandbox  makes pictures safe
```

The Glass does as little as possible. It's basically a screen with a speaker and a microphone.

## Security on an old device

The Glass hasn't had a security update in years, so it can't be trusted to make secure connections to servers. More specifically, to my Raspberry Pi, which is acting as the brain.

So perhaps the most technically impressive part of this project is the encryption system, which lets the Glass and the Pi communicate securely using the Noise protocol over plain HTTP. The app on the Glass has the Pi's public key built in, so it knows it's really talking to my Pi. The Pi keeps a list of devices it trusts, so it knows it's really talking to my Glass.

All this because I wanted to wear it outside the house :(

## Some optimizations

The first version took 5 to 6 seconds to reply after I stopped talking, which made real work excruciating.

Part of that was a 2-second wait before it sent my question, so I cut it to 1.5. Then I had it start speaking before the model finished its answer. Now talking back and forth feels much snappier.

## Final thoughts

People say Google Glass failed because it was "ahead of its time", which really means it had no use case besides looking cool.

Now smart glasses are back, led by Meta. But its not that different:

- **Hands-free photos and video.** Glass did that in 2013.
- **Music without earbuds in.** Glass did that in 2013.
- **An actually useful AI assistant.** Glass didn't do that.

I don't know if adding an agent to smart glasses will be enough to make it a successful product 13 years later, but I know I am happy that my impulse buy now has an actual use besides just looking cool.