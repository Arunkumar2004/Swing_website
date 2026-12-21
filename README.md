# SWING website

Static site: no build step, no framework. HTML, CSS and a little JavaScript.

```
index.html          all page content (generated from _src/website.py in the brand kit)
style.css           brand tokens at the top: colours and fonts from the SWING Brand Book
script.js           mobile menu, one gentle reveal, footer year
images/brand/       logo SVGs, favicon, share image
```

To change text: edit `index.html` directly, or edit `_src/website.py` in the brand kit and re-run it.
Brand rules: black #0A0B0D, Swing Amber #FFB020, Space Grotesk / Inter / IBM Plex Mono. No blue.
