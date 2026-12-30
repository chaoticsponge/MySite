// MusicMeta in the browser, rewritten from metadata_update.py and add_lyrics.py.
// The song stays on this device. Only its title and artist are sent, to look it up.
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const nameInput = $("song-name");
  if (!nameInput) return;

  /* ---------- Reading a messy file name ---------- */
  const DASH_END = /\s*[-–—_:]+\s*$/;
  const EDGES = /^[ \-–—_:：]+|[ \-–—_:：]+$/g;
  const VIDEO_WORDS = [
    /\s+(?:ft\.?|feat\.?|featuring)\s+.+$/i,
    /\s*\+\s*lyrics?\b.*$/i,
    ...["with\\s+lyrics?", "lyrics?", "official\\s+hd\\s+(?:music\\s+)?video", "official\\s+(?:music\\s+)?video",
      "official\\s+audio", "official\\s+visuali[sz]er", "official\\s+lyric\\s+video", "lyric\\s+video", "music\\s+video",
      "directions\\s+(?:music\\s+)?video", "audio\\s+only", "album\\s+version\\s+video", "album\\s+version",
      "single\\s+version", "video", "visuali[sz]er", "full\\s+album", "official", "remastered\\s+hd",
      "remaster(?:ed)?", "hd", "4k"].map(function (words) { return new RegExp("\\s*[-|:]*\\s*" + words + "\\s*$", "i"); })
  ];
  const TRAILING_WORDS = ["lyrics?", "song", "hymn", "choir", "music", "video", "official"]
    .map(function (word) { return new RegExp("\\s*[([]?\\s*" + word + "\\s*[)\\]]?\\s*$", "i"); });
  const ARTIST_SPLIT = /\s*(?:,|;|\+|\b(?:feat|ft)\.?\s+|\bfeaturing\s+|\bwith\s+)\s*/i;

  function tidy(value) {
    return value.trim().replace(/＿/g, "_").replace(/，/g, ",").replace(/：/g, ":").replace(/⧸/g, "/").replace(/\s+/g, " ");
  }

  function cleanName(value) {
    value = tidy(value).split(/\s*[[(（【]/)[0]
      .replace(/([a-z])ft\./gi, "$1 ft.").replace(/([a-z])feat\./gi, "$1 feat.");
    VIDEO_WORDS.forEach(function (pattern) { value = value.replace(pattern, ""); });
    value = value.replace(/\s*[|/]\s*$/, "").replace(DASH_END, "").replace(/\s+[-–—_:]+\s+/g, " - ");
    TRAILING_WORDS.forEach(function (pattern) { value = value.replace(pattern, ""); });
    return value.replace(/\s+/g, " ").replace(EDGES, "");
  }

  function cleanLookup(value) {
    return tidy(value).replace(/\s*[|/]\s*$/, "").replace(DASH_END, "").replace(EDGES, "");
  }

  function artistNames(value) {
    const names = value.split(ARTIST_SPLIT).map(cleanName).filter(Boolean);
    if (names.length > 1 && names[1].toLowerCase() === "the creator") names.splice(0, 2, names[0] + ", " + names[1]);
    return names;
  }

  function artistList(value) { return [...new Set(artistNames(value))].join(", "); }

  function splitArtistTitle(value) {
    for (const mark of [" - ", " – ", " — ", "：", ":"]) {
      const at = value.indexOf(mark);
      if (at < 0) continue;
      const artist = value.slice(0, at).trim(), title = value.slice(at + mark.length).trim();
      if (artist && title) return { artist: artist, title: title };
    }
    return null;
  }

  function parseName(file) {
    const stem = file.replace(/\.(mp3|m4a|flac|ogg|opus)$/i, "");
    const at = stem.lastIndexOf("_");
    if (at < 0) {
      const name = cleanName(stem), split = splitArtistTitle(name);
      return split ? { title: cleanName(split.title), artist: artistList(split.artist) } : { title: name, artist: "" };
    }
    const title = cleanName(stem.slice(0, at)), artist = artistList(cleanName(stem.slice(at + 1)));
    if (["", "NA", "N/A", "UNKNOWN", "NONE", "NULL"].includes(artist.toUpperCase())) {
      const split = splitArtistTitle(title);
      return split ? { title: cleanName(split.title), artist: cleanName(split.artist) } : { title: title, artist: "" };
    }
    return { title: title, artist: artist };
  }

  /* ---------- Is it the same song? ---------- */
  function normalize(value) {
    return value.toLowerCase().replace(/&/g, "and").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  // Same measure as rapidfuzz's token_sort_ratio: sort the words, then compare what they share.
  function similarity(left, right) {
    const a = [...normalize(left).split(" ").sort().join(" ")], b = [...normalize(right).split(" ").sort().join(" ")];
    if (!a.length && !b.length) return 1;
    let row = new Array(b.length + 1).fill(0);
    a.forEach(function (letter) {
      const next = [0];
      b.forEach(function (other, i) { next.push(letter === other ? row[i] + 1 : Math.max(row[i + 1], next[i])); });
      row = next;
    });
    return 2 * row[b.length] / (a.length + b.length);
  }

  function artistSimilarity(left, right) {
    const a = artistNames(left), b = artistNames(right);
    let best = 0;
    (a.length ? a : [left]).forEach(function (one) {
      (b.length ? b : [right]).forEach(function (two) { if (one && two) best = Math.max(best, similarity(one, two)); });
    });
    return best;
  }

  function matchScore(title, artist, found) {
    const score = similarity(title, found.title);
    return artist ? score * 0.7 + artistSimilarity(artist, found.artist) * 0.3 : score;
  }

  /* ---------- MusicBrainz ---------- */
  function credit(item) {
    return (item["artist-credit"] || []).map(function (part) { return part.name || (part.artist || {}).name; }).filter(Boolean).join(", ");
  }

  function releaseRank(release, artist) {
    const group = release["release-group"] || {}, by = credit(release);
    const place = function (list, value, other) { const i = list.indexOf((value || "").toLowerCase()); return i < 0 ? other : i; };
    const mixed = (group["secondary-types"] || []).some(function (type) { return type.toLowerCase() === "compilation"; });
    return [
      by && artistSimilarity(artist, by) >= 0.8 ? 0 : 1,
      mixed || normalize(by) === "various artists" ? 1 : 0,
      place(["official", "promotion", "bootleg", "pseudo-release"], release.status, 9),
      place(["album", "ep", "single", "other"], group["primary-type"], 4),
      release.date || "9999"
    ];
  }

  function compareRank(a, b) {
    for (let i = 0; i < a.length; i += 1) { if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1; }
    return 0;
  }

  function readRecording(recording, artist) {
    const top = (recording.releases || []).map(function (item) { return { item: item, rank: releaseRank(item, artist) }; })
      .sort(function (a, b) { return compareRank(a.rank, b.rank); })[0];
    const release = top ? top.item : {};
    const medium = (release.media || [])[0] || {};
    return {
      title: recording.title || "", artist: credit(recording),
      album: (release["release-group"] || {}).title || release.title || "", albumArtist: credit(release),
      date: release.date || "", disc: medium.position ? String(medium.position) : "",
      track: ((medium.track || [])[0] || {}).number || "", tracks: medium["track-count"] || "",
      isrc: (recording.isrcs || [])[0] || "", recordingId: recording.id || "", releaseId: release.id || "",
      rank: top ? top.rank : [9, 9, 9, 9, "9999"]
    };
  }

  const wait = function (ms) { return new Promise(function (done) { setTimeout(done, ms); }); };
  let nextRequest = 0;

  async function musicbrainz(query, onBusy) {
    // It turns some searches away when it is busy and asks for a retry a second later.
    for (let attempt = 1; ; attempt += 1) {
      // MusicBrainz asks for no more than one request a second.
      const now = Date.now(), start = Math.max(now, nextRequest);
      nextRequest = start + 1100;
      await wait(start - now);
      try {
        const answer = await fetch("https://musicbrainz.org/ws/2/recording?" + new URLSearchParams({ query: query, fmt: "json", limit: 10 }));
        if (answer.ok) return (await answer.json()).recordings || [];
      } catch (error) { /* busy answers can also arrive as network errors */ }
      if (attempt === 8) throw new Error("busy");
      onBusy();
      await wait(250 * attempt);
    }
  }

  async function findSong(title, artist, onBusy) {
    const pairs = artist ? [[title, artistNames(artist)[0] || artist], [title, artist], [artist, title]] : [[title, ""]];
    const seen = new Set();
    for (const pair of pairs) {
      const t = cleanLookup(pair[0]), a = artistList(pair[1]), key = normalize(t) + "|" + normalize(a);
      if (!t || seen.has(key)) continue;
      seen.add(key);
      const quote = function (value) { return '"' + value.replace(/[\\"]/g, "\\$&") + '"'; };
      let best = null;
      const artists = new Set();
      (await musicbrainz("recording:" + quote(t) + (a ? " AND artist:" + quote(a) : ""), onBusy)).forEach(function (recording) {
        const found = readRecording(recording, a);
        found.score = matchScore(t, a, found);
        if (found.score < (a ? 0.82 : 0.96)) return;
        artists.add(normalize(found.artist));
        // Equal scores: prefer the artist's own album over a compilation, then the earliest release.
        if (!best || found.score > best.score || (found.score === best.score && compareRank(found.rank, best.rank) < 0)) best = found;
      });
      if (!a && artists.size > 1) return { shared: true };
      if (best) return best;
    }
    return null;
  }

  /* ---------- Cover and lyrics ---------- */
  async function findCover(releaseId) {
    if (!releaseId) return null;
    const item = "mbid-" + releaseId, base = "https://archive.org/cors/" + item + "/";
    const sources = [
      async function () {
        const list = await fetch(base + "index.json");
        if (!list.ok) return null;
        const front = (await list.json()).images.find(function (image) { return image.front; });
        return front ? base + item + "-" + front.id + "_thumb500.jpg" : null;
      },
      async function () { return "https://coverartarchive.org/release/" + releaseId + "/front-500"; }
    ];
    for (const source of sources) {
      try {
        const url = await source();
        const answer = url && await fetch(url);
        if (!answer || !answer.ok) continue;
        const bytes = new Uint8Array(await answer.arrayBuffer());
        const type = bytes[0] === 0xff && bytes[1] === 0xd8 ? "image/jpeg" : bytes[0] === 0x89 && bytes[1] === 0x50 ? "image/png" : "";
        if (type) return { bytes: bytes, type: type };
      } catch (error) { /* try the next place */ }
    }
    return null;
  }

  function roughSimilarity(left, right) {
    const a = normalize(left), b = normalize(right);
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (a.includes(b) || b.includes(a)) return 0.85;
    const x = new Set(a.split(" ")), y = new Set(b.split(" "));
    const shared = [...x].filter(function (word) { return y.has(word); }).length;
    return shared / (x.size + y.size - shared);
  }

  async function findLyrics(song, seconds) {
    const answer = await fetch("https://lrclib.net/api/search?" + new URLSearchParams({ track_name: song.title, artist_name: song.artist }));
    if (!answer.ok) return null;
    let best = null;
    (await answer.json()).forEach(function (item) {
      const close = seconds && item.duration ? Math.max(0, 1 - Math.abs(seconds - item.duration) / 12) : 0;
      const score = roughSimilarity(song.title, item.trackName || "") * 0.55 + roughSimilarity(song.artist, item.artistName || "") * 0.3 + close * 0.15;
      if (score >= 0.65 && (item.plainLyrics || item.syncedLyrics) && score > (best ? best.score : 0)) best = { score: score, item: item };
    });
    if (!best) return null;
    const stamp = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g, timed = [];
    (best.item.syncedLyrics || "").split(/\r?\n/).forEach(function (line) {
      const text = line.replace(stamp, "").trim();
      if (text) for (const at of line.matchAll(stamp)) timed.push([text, (at[1] * 60 + +at[2]) * 1000 + +(at[3] || "0").padEnd(3, "0")]);
    });
    timed.sort(function (a, b) { return a[1] - b[1]; });
    const plain = (best.item.plainLyrics || timed.map(function (line) { return line[0]; }).join("\n")).trim();
    return plain ? { plain: plain, timed: timed } : null;
  }

  /* ---------- Writing the MP3 ---------- */
  const text = new TextEncoder();
  const join = function (parts) {
    const all = new Uint8Array(parts.reduce(function (sum, part) { return sum + part.length; }, 0));
    let at = 0;
    parts.forEach(function (part) { all.set(part, at); at += part.length; });
    return all;
  };
  const size7 = function (n) { return [n >>> 21 & 127, n >>> 14 & 127, n >>> 7 & 127, n & 127]; };
  const size8 = function (n) { return [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255]; };
  const latin = function (value) { return text.encode(value); };

  function frame(id, body) { return join([latin(id), size7(body.length), [0, 0], body]); }

  function buildTag(song, cover, lyrics) {
    const frames = [], add = function (id, value) { if (value) frames.push(frame(id, join([[3], text.encode(value)]))); };
    add("TIT2", song.title);
    add("TPE1", song.artist);
    add("TALB", song.album);
    add("TPE2", song.albumArtist || song.artist);
    add("TDRC", song.date);
    add("TRCK", song.track && song.track + (song.tracks ? "/" + song.tracks : ""));
    add("TPOS", song.disc);
    add("TSRC", song.isrc);
    [["musicbrainz_trackid", song.recordingId], ["musicbrainz_albumid", song.releaseId]].forEach(function (pair) {
      add("TXXX", pair[1] && pair[0] + "\0" + pair[1]);
    });
    if (lyrics) {
      frames.push(frame("USLT", join([[3], latin("eng"), [0], text.encode(lyrics.plain)])));
      if (lyrics.timed.length) {
        frames.push(frame("SYLT", join([[3], latin("eng"), [2, 1, 0]].concat(lyrics.timed.flatMap(function (line) {
          return [text.encode(line[0]), [0], size8(line[1])];
        })))));
      }
    }
    if (cover) frames.push(frame("APIC", join([[0], latin(cover.type), [0, 3, 0], cover.bytes])));
    const body = join(frames);
    return join([latin("ID3"), [4, 0, 0], size7(body.length), body]);
  }

  // Returns the sound without its old tags, or null when this isn't an MP3.
  function soundOnly(bytes) {
    let start = 0, end = bytes.length;
    const is = function (at, word) { return [...word].every(function (letter, i) { return bytes[at + i] === letter.charCodeAt(0); }); };
    while (is(start, "ID3")) {
      const size = (bytes[start + 6] & 127) << 21 | (bytes[start + 7] & 127) << 14 | (bytes[start + 8] & 127) << 7 | bytes[start + 9] & 127;
      start += 10 + size + (bytes[start + 5] & 16 ? 10 : 0);
    }
    while (start < end && bytes[start] === 0) start += 1;
    if (end - start > 128 && is(end - 128, "TAG")) end -= 128;
    for (let i = start; i < Math.min(start + 4096, end - 2); i += 1) {
      const b = bytes[i + 1];
      if (bytes[i] === 0xff && (b & 0xe0) === 0xe0 && (b & 0x18) !== 0x08 && (b & 0x06) === 0x02) return bytes.subarray(i, end);
    }
    return null;
  }

  /* ---------- The page ---------- */
  const SAMPLE = "Shot Down (Official Video)_Josh Woodward.mp3";
  // MusicBrainz's own answer for the sample, kept for the times it is too busy.
  const SAMPLE_SONG = {
    title: "Shot Down", artist: "Josh Woodward", album: "The Beautiful Machine", albumArtist: "Josh Woodward",
    date: "2014-05-27", disc: "1", track: "2", tracks: 13, isrc: "QMPKX1438676", score: 1, saved: true,
    recordingId: "4cdffcb4-1c45-4b17-b1f9-8539c8f386ad", releaseId: "de5c6a49-a5ec-41d9-9117-a128898fa099"
  };
  const status = $("song-status"), save = $("song-save"), picker = $("song-file"), card = $("song-card");
  const drop = $("song-drop"), art = $("song-art"), player = $("song-player");
  let file = null, sound = null, result = null, run = 0, artUrl = "", playUrl = "";

  function show(id, value) {
    const line = $(id);
    line.textContent = value || "Not found";
    line.classList.toggle("missing", !value);
  }

  function reset(message) {
    run += 1;
    result = null;
    save.disabled = true;
    card.classList.remove("done");
    art.removeAttribute("src");
    art.alt = "";
    $("song-title").textContent = nameInput.value || "No name yet";
    $("song-artist").textContent = "";
    ["song-album", "song-track", "song-lyrics", "song-old"].forEach(function (id) { $(id).textContent = ""; });
    status.textContent = message || "";
    return run;
  }

  function seconds() {
    return new Promise(function (done) {
      if (!playUrl) { done(0); return; }
      if (player.duration) { done(player.duration); return; }
      player.addEventListener("loadedmetadata", function () { done(player.duration); }, { once: true });
      setTimeout(function () { done(0); }, 3000);
    });
  }

  async function lookUp() {
    const name = nameInput.value.trim(), guess = parseName(name);
    if (!guess.title) { reset("Type a song name first."); return; }
    const mine = reset("Looking for “" + guess.title + "”" + (guess.artist ? " by " + guess.artist : "") + "…");
    card.classList.add("busy");
    try {
      const song = await findSong(guess.title, guess.artist, function () {
        if (name === SAMPLE) throw new Error("use the saved answer");
        if (mine === run) status.textContent = "MusicBrainz is busy. Trying again…";
      }).catch(function (error) {
        if (name === SAMPLE) return SAMPLE_SONG;
        throw error;
      });
      if (mine !== run) return;
      if (song && song.shared) {
        status.textContent = "Several artists have a song with this name. Add the artist, like Title_Artist, and try again.";
        return;
      }
      if (!song) {
        status.textContent = "No confident match, so nothing was changed. " + (guess.artist ? "Check the spelling" : "Add the artist, like Title_Artist") + " and try again.";
        return;
      }
      $("song-title").textContent = song.title;
      if (name === SAMPLE) {
        // The sample's licence asks for a credit: the title links to the original.
        const link = document.createElement("a");
        link.href = "https://archive.org/details/jamendo-118684";
        link.target = "_blank";
        link.rel = "noopener";
        link.title = "Original song, licensed CC BY 3.0. The sample here is shortened.";
        link.textContent = song.title;
        $("song-title").replaceChildren(link);
      }
      $("song-artist").textContent = song.artist;
      $("song-old").textContent = name;
      show("song-album", song.album && song.album + (song.date ? " (" + song.date.slice(0, 4) + ")" : ""));
      show("song-track", song.track && song.track + (song.tracks ? " of " + song.tracks : ""));
      card.classList.add("done");
      status.textContent = "Found it. Getting the cover and lyrics…";
      const length = await seconds();
      const extras = await Promise.all([findCover(song.releaseId), findLyrics(song, length).catch(function () { return null; })]);
      if (mine !== run) return;
      const cover = extras[0], lyrics = extras[1];
      if (cover) {
        URL.revokeObjectURL(artUrl);
        artUrl = URL.createObjectURL(new Blob([cover.bytes], { type: cover.type }));
        art.src = artUrl;
        art.alt = "Cover of " + (song.album || song.title);
      }
      const lines = lyrics ? lyrics.plain.split("\n").filter(function (line) { return line.trim(); }).length : 0;
      show("song-lyrics", lyrics && lines + " lines" + (lyrics.timed.length ? ", timed to the music" : ""));
      result = { song: song, cover: cover, lyrics: lyrics };
      save.disabled = !sound;
      status.textContent = Math.round(song.score * 100) + "% match on the name." + (song.saved ? " MusicBrainz is busy, so this is its saved answer." : "") + (cover ? "" : " No cover found.") + (sound ? " Your file is ready." : " Choose an MP3 to save this into it.");
    } catch (error) {
      if (mine === run) status.textContent = "MusicBrainz is too busy to answer right now. Try again in a minute, or use the sample song.";
    } finally {
      if (mine === run) card.classList.remove("busy");
    }
  }

  async function useFile(chosen, name) {
    const mine = reset("Reading the file…");
    file = null;
    sound = null;
    player.hidden = true;
    if (chosen.size > 80 * 1024 * 1024) { status.textContent = "That file is over 80 MB. Try a single song."; return; }
    const bytes = new Uint8Array(await chosen.arrayBuffer());
    if (mine !== run) return;
    nameInput.value = name || chosen.name;
    const found = soundOnly(bytes);
    if (!found) { reset("This demo only reads MP3 files. You can still look up the name."); return; }
    file = chosen;
    sound = found;
    URL.revokeObjectURL(playUrl);
    playUrl = URL.createObjectURL(new Blob([found], { type: "audio/mpeg" }));
    player.src = playUrl;
    player.hidden = false;
    lookUp();
  }

  $("song-form").addEventListener("submit", function (event) { event.preventDefault(); lookUp(); });
  $("song-choose").addEventListener("click", function () { picker.click(); });
  picker.addEventListener("change", function () { if (picker.files[0]) useFile(picker.files[0]); picker.value = ""; });
  $("song-sample").addEventListener("click", async function () {
    const mine = reset("Fetching the sample…");
    try {
      const answer = await fetch(this.dataset.src);
      if (!answer.ok) throw new Error("missing");
      const blob = await answer.blob();
      if (mine === run) useFile(blob, SAMPLE);
    } catch (error) { if (mine === run) status.textContent = "The sample didn’t load. Try your own MP3."; }
  });
  ["dragover", "dragleave", "drop"].forEach(function (type) {
    drop.addEventListener(type, function (event) {
      event.preventDefault();
      drop.classList.toggle("over", type === "dragover");
      if (type === "drop" && event.dataTransfer.files[0]) useFile(event.dataTransfer.files[0]);
    });
  });
  save.addEventListener("click", function () {
    if (!result || !sound) return;
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([buildTag(result.song, result.cover, result.lyrics), sound], { type: "audio/mpeg" }));
    link.href = url;
    link.download = (result.song.title + "_" + result.song.artist).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 180) + ".mp3";
    link.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  });

  window.musicmeta = { parseName: parseName, similarity: similarity, artistSimilarity: artistSimilarity };
})();
