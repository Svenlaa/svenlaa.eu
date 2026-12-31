---
title: "Trying Mac as a Windows and Linux user"
pubDate: 2026-05-20T19:53:50Z
tags: ["tech"]
---

I switched from a 9 year old i5 processor on a Windows laptop to an M3 MacBook Pro at work. At home I still use Linux (Debian with GNOME).

Speed is an obvious improvement, and more programs are available on Mac, or arrive there first. Laravel Herd is very nice for managing PHP, Node.js, and Nginx. It's also on Windows, but I wasn't using it because of potential switching costs. There aren't any. It's very nice, would recommend. Good to note that Herd was on Mac before Windows, and it's not on Linux.

## Shortcuts and window management

Shortcuts are easy to get used to, to the point I already try to hit `Command`/`Alt` + `A` on Linux to select all text. Hitting `Command` with my left thumb is easier than `Control` with the pinky on the same hand.

I use the same Keychron B1 Pro on both of my devices. Otherwise I would have a lot to complain about the European ISO layout. I like ANSI.

Still, there are third-party apps for things that shouldn't need to exist:

- There is no `Win` + `1` or `Win` + `2` binding to launch the first or second app in the dock. There's a third-party app that helps with this.
- I want to snap a window to the left side of the screen, like `Win` + `Left Arrow`. No. Install Rectangle for that. Good shape. Now you can snap with `Control` + `Option` + `Left Arrow`. Why do I need a third-party app for this?
- Spotlight or Raycast is required because you can't hit `Windows` and start typing the app name. There is no "start" menu, so a launcher is a requirement.

Natural scrolling is also a horrible default for scrollwheels, although great for touch surfaces like touchscreens and the Magic Mouse.

I hate that you can `Command` + `W` all your tabs, but it doesn't close the app. You can still `Command` + `Tab` to it. You should've pressed `Command` + `Q` instead. I also don't like that `Command` + `Tab` switches through open apps instead of all open windows. To switch between windows of the app you've opened, you need to use `Command` + `Backtick`. GNOME handles that the same way, so that wasn't really new to me.

## Software and permissions

Homebrew is a competent package manager. Not having installer steps like on Windows for the most part is really nice. All you have to do is drag an icon to the Applications folder and you're done. After you accept the permissions.

You will accept all permissions due to alert fatigue. Why has PhpStorm asked me several times to read my files? I do not know. But it gets access to basically everything it asks because I hope it stops asking if I say yes to everything. There's gotta be a limit, right? Right?

## Terminal and wrapping up

I really like that I can use the Unix-like commands that I know from Linux. That was a big reason for wanting to try out macOS. I can finally `rm -rf`.

Unsurprisingly, a 2 year old laptop that probably retailed at $1500 is faster than a 9 year old laptop that retailed at half that. The speed gain has been really nice. Pair that with a terminal that works the same as Linux, more app availability, and shiny toy syndrome, and I'm glad I switched.
