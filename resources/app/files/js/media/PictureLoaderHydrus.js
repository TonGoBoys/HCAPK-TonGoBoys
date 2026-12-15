"use strict";

class PictureLoaderHydrus {
  // Build Hydrus tag array from query string and blacklist string.
  // AND: space-separated tokens (e.g. "wolf male")
  // OR:  pipe-separated within a token (e.g. "lucario|fox")
  // NOT: leading dash (e.g. "-explicit" or blacklist field)
  // Underscores in tag tokens are converted to spaces, matching Hydrus tag conventions.
  static underscoreToSpace(tag) {
    return tag.replace(/_/g, " ");
  }

  static buildTagArray(strQuery, strBlacklist) {
    let tags = [];

    if (strQuery && strQuery.trim() !== "") {
      let tokens = strQuery.trim().split(/\s+/);
      for (let token of tokens) {
        if (token === "") continue;
        if (token.includes("|")) {
          let parts = token
            .split("|")
            .filter((t) => t !== "")
            .map(PictureLoaderHydrus.underscoreToSpace);
          if (parts.length > 1) {
            tags.push(parts);
          } else if (parts.length === 1) {
            tags.push(parts[0]);
          }
        } else {
          tags.push(PictureLoaderHydrus.underscoreToSpace(token));
        }
      }
    }

    if (strBlacklist && strBlacklist.trim() !== "") {
      let tokens = strBlacklist.trim().split(/\s+/);
      for (let token of tokens) {
        if (token === "") continue;
        // Convert underscores before adding the negation prefix.
        if (token.startsWith("-")) {
          tags.push("-" + PictureLoaderHydrus.underscoreToSpace(token.slice(1)));
        } else {
          tags.push("-" + PictureLoaderHydrus.underscoreToSpace(token));
        }
      }
    }

    return tags;
  }

  static getPictures(strQuery, strBlacklist, nPort, strApiKey, nPicturesToGet, callback) {
    if (PictureLoaderHydrus.callbackOnLoad !== undefined) {
      if (typeof NotifMessage !== "undefined") {
        NotifMessage.displayError("Can't send the request, another Hydrus request is still processing.");
      }
      return;
    }

    PictureLoaderHydrus.callbackOnLoad = callback;
    PictureLoaderHydrus.nPort = nPort;
    PictureLoaderHydrus.strApiKey = strApiKey;
    PictureLoaderHydrus.nPicturesToGet = nPicturesToGet;
    PictureLoaderHydrus.collectedUrls = [];
    PictureLoaderHydrus.metadataChunkIndex = 0;
    PictureLoaderHydrus.pendingHashes = [];

    let tagArray = PictureLoaderHydrus.buildTagArray(strQuery, strBlacklist);
    let baseUrl = `http://127.0.0.1:${nPort}`;
    let searchUrl = `${baseUrl}/get_files/search_files?tags=${encodeURIComponent(JSON.stringify(tagArray))}&return_hashes=true&Hydrus-Client-API-Access-Key=${encodeURIComponent(strApiKey)}`;

    fetch(searchUrl).then(
      function (r) {
        PictureLoaderHydrus.onSearchResponse(r);
      },
      function () {
        PictureLoaderHydrus.onNetworkError();
      },
    );
  }

  static async onSearchResponse(response) {
    if (!response.ok) {
      let msg =
        response.status === 401 || response.status === 403
          ? "Hydrus API key is invalid or lacks permissions."
          : `Hydrus search failed (HTTP ${response.status}). Is Hydrus running?`;
      PictureLoaderHydrus.triggerCallback([], msg);
      return;
    }

    let json;
    try {
      json = await response.json();
    } catch (e) {
      PictureLoaderHydrus.onNetworkError();
      return;
    }
    let hashes = json.hashes || [];

    if (hashes.length === 0) {
      PictureLoaderHydrus.triggerCallback([], "No results found. Check your tags and try again.");
      return;
    }

    // Fisher-Yates shuffle — Hydrus has no server-side random order.
    for (let k = hashes.length - 1; k > 0; k--) {
      let r = Math.floor(Math.random() * (k + 1));
      let tmp = hashes[k];
      hashes[k] = hashes[r];
      hashes[r] = tmp;
    }

    // Fetch up to 2× the requested count (extra covers MIME-type rejects).
    let fetchCount = Math.min(hashes.length, Math.max(PictureLoaderHydrus.nPicturesToGet * 2, 512));
    PictureLoaderHydrus.pendingHashes = hashes.slice(0, fetchCount);
    PictureLoaderHydrus.metadataChunkIndex = 0;
    PictureLoaderHydrus.fetchNextMetadataChunk();
  }

  static fetchNextMetadataChunk() {
    let chunkSize = 256;
    let start = PictureLoaderHydrus.metadataChunkIndex * chunkSize;
    let chunk = PictureLoaderHydrus.pendingHashes.slice(start, start + chunkSize);

    if (chunk.length === 0 || PictureLoaderHydrus.collectedUrls.length >= PictureLoaderHydrus.nPicturesToGet) {
      PictureLoaderHydrus.triggerCallback(PictureLoaderHydrus.collectedUrls, null);
      return;
    }

    let baseUrl = `http://127.0.0.1:${PictureLoaderHydrus.nPort}`;
    let metaUrl = `${baseUrl}/get_files/file_metadata?hashes=${encodeURIComponent(JSON.stringify(chunk))}&Hydrus-Client-API-Access-Key=${encodeURIComponent(PictureLoaderHydrus.strApiKey)}`;

    fetch(metaUrl).then(
      function (r) {
        PictureLoaderHydrus.onMetadataResponse(r);
      },
      function () {
        PictureLoaderHydrus.onNetworkError();
      },
    );
  }

  static async onMetadataResponse(response) {
    if (!response.ok) {
      PictureLoaderHydrus.triggerCallback([], `Hydrus metadata fetch failed (HTTP ${response.status}).`);
      return;
    }

    let json;
    try {
      json = await response.json();
    } catch (e) {
      PictureLoaderHydrus.onNetworkError();
      return;
    }
    let metadata = json.metadata || [];

    const allowedMimes = new Set([
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "image/apng",
      "video/webm",
      "video/mp4",
      "video/gif",
      "video/webp",
      "video/apng",
    ]);

    for (let item of metadata) {
      if (PictureLoaderHydrus.collectedUrls.length >= PictureLoaderHydrus.nPicturesToGet) break;

      if (!allowedMimes.has(item.mime)) continue;

      let fileUrl = `http://127.0.0.1:${PictureLoaderHydrus.nPort}/get_files/file?hash=${item.hash}&Hydrus-Client-API-Access-Key=${encodeURIComponent(PictureLoaderHydrus.strApiKey)}`;

      if (typeof blacklistedPictures !== "undefined" && blacklistedPictures[fileUrl]) continue;

      // Record MIME so ImageManager.isVideoUrl can detect videos by URL.
      if (typeof mapHydrusMimeByUrl !== "undefined") {
        mapHydrusMimeByUrl[fileUrl] = item.mime;
      }

      PictureLoaderHydrus.collectedUrls.push(fileUrl);
    }

    if (PictureLoaderHydrus.collectedUrls.length >= PictureLoaderHydrus.nPicturesToGet) {
      PictureLoaderHydrus.triggerCallback(PictureLoaderHydrus.collectedUrls, null);
      return;
    }

    ++PictureLoaderHydrus.metadataChunkIndex;
    PictureLoaderHydrus.fetchNextMetadataChunk();
  }

  static onNetworkError() {
    PictureLoaderHydrus.triggerCallback(
      [],
      "Network error connecting to Hydrus. Make sure Hydrus is running and the port is correct.",
    );
  }

  static triggerCallback(urls, errorMsg) {
    let callback = PictureLoaderHydrus.callbackOnLoad;
    PictureLoaderHydrus.callbackOnLoad = undefined;

    if (errorMsg && typeof NotifMessage !== "undefined") {
      NotifMessage.displayError(errorMsg);
    }

    if (callback) {
      callback({ urls: urls, error: errorMsg });
    }
  }
}

PictureLoaderHydrus.callbackOnLoad = undefined;
PictureLoaderHydrus.nPort = 45869;
PictureLoaderHydrus.strApiKey = "";
PictureLoaderHydrus.nPicturesToGet = 0;
PictureLoaderHydrus.pendingHashes = [];
PictureLoaderHydrus.collectedUrls = [];
PictureLoaderHydrus.metadataChunkIndex = 0;
