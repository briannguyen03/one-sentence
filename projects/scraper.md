---
title: A co-op job scraper
line: Turns my university's job portal into files I can search.
made: Python, Selenium, Bash
when: July 2025
repo: lim_scraper
draft: true
---

Co-op postings at UVic live in a portal where you open them one at a time. I wanted to search them, sort them by deadline, and compare them with my résumé, so I wrote something to collect them.

## What you get

One table with every job's title, company, location, status and deadline, and a text file for each description. After that it's ordinary files, and any tool works.

There's an optional second step that sends the descriptions and a résumé to a matching service running on your own computer, and saves how well each one fits.

## It never touches your password

You log in yourself, in a real browser window, and the script waits until you say you're in. It can save the session for next time. Everything it collects stays on your computer, and git ignores all of it.

## What's fragile

- It reads the page as it's laid out today. If the portal changes, it breaks.
- Two jobs with the same title overwrite each other's description. Naming files by job number would fix that.
- It pauses every ten jobs to ask whether to go on.

It's a personal tool and isn't affiliated with the university. Check the portal's terms before running it.
