# Zyro

[Read the latest headlines](https://zyro.apoorvdarshan.com) from The New York Times and The Athletic in one place. Browse eight sections or search across all ten RSS feeds, including Politics and Opinion.

## Try a search

Press **⌘K** on Mac or **Ctrl+K** on Windows and Linux to focus the search box. Search covers the headlines and summaries currently in the feeds, so older stories may drop out.

| Try | What matches |
| --- | --- |
| `AI` | Both “AI” and “A.I.”, but not “said” |
| `tech` | Words starting with “tech”, including “technology” |
| `climate policy` | Both words, in either order, anywhere in the headline or summary |

Zyro shows each article URL once. If a feed is unavailable, search still returns matches from the others.

## Run locally

From the repository root, start a static server with Python 3:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ with an internet connection. The browser fetches public RSS feeds directly, so there's no build step, API key, or application backend to set up.

The [feed list and search logic](script.js) map **Entertainment** to the Times’ Arts feed and **Sports** to The Athletic. Each feed is cached in memory for ten minutes. Reload the page to fetch fresh headlines sooner.

The site code is available under the [MIT License](LICENSE).
