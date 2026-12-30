# -*- coding: utf-8 -*-
"""100% pure-Python (stdlib only), Zapier-free YouTube Data API v3 + Analytics v2 tool for @dour_nl.
Reads private OAuth credentials strictly from ~/.gemini/antigravity/scratch/youtube-secrets/ (NEVER inside git).
Includes a hard Channel-ID safety guard (UCwCsc2pSS2CIpwQBL5_UDnQ) AND hard V50 upload_gate.mjs lock.

Nothing reaches YouTube (upload, schedule or replacement) before Maryam has approved that exact file in the command room.
The approval is checked by video-standards/upload_gate.mjs in the private repo solonovate-studio.
No folder, no answer or any non-APPROVED result means: not approved (leave the slot empty).
"""
import argparse, datetime, hashlib, http.server, json, os, socketserver, subprocess, sys, urllib.error, urllib.parse, urllib.request, webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(HERE, ".."))
QUEUE_PATH = os.path.join(HERE, "master-youtube-queue.json")
FILM_DIR = os.path.join(HERE, "film")

EXPECTED_CHANNEL_ID = "UCwCsc2pSS2CIpwQBL5_UDnQ"
WEEK2_RAMP_DATE = datetime.date(2027, 1, 3)  # Week 1: 2/day; Week 2+ (>=2027-01-03): 3/day
SLOTS_2_UTC = [(8, 0), (18, 0)]              # 09:00 & 19:00 CET (11:30 & 21:30 Tehran)
SLOTS_3_UTC = [(8, 0), (13, 0), (18, 0)]     # 09:00, 14:00 & 19:00 CET (11:30, 16:30 & 21:30 Tehran)
SECRETS_DIR = os.path.join(os.path.expanduser("~"), ".gemini", "antigravity", "scratch", "youtube-secrets")
CLIENT_SECRET_PATH = os.path.join(SECRETS_DIR, "client_secret.json")
TOKEN_PATH = os.path.join(SECRETS_DIR, "token-dour-nl.json")
LAYOUT = 2  # 2 = Shorts safe zone + V26 + V35 (30 Dec 2026)

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
]

PLAYLIST_IDS = {
    "survival": "PLRh8YNON0ZW8",
    "training_wheels": "PLCeN8mTGXsKo",
    "persian_traps": "PLFZuisbZxIsA",
    "real_dutch": "PLHr92fmIZDGI",
}


class NotApproved(RuntimeError):
    pass


def gate_path():
    roots = [
        os.environ.get("SOLONOVATE_STUDIO", ""),
        os.path.join(REPO_ROOT, "..", "solonovate-studio"),
        os.path.join(REPO_ROOT, "..", "Solonovate-studio"),
        os.path.join(os.path.expanduser("~"), ".gemini", "antigravity", "scratch", "solonovate-studio"),
    ]
    return next((g for g in (os.path.join(x, "video-standards", "upload_gate.mjs") for x in roots if x) if os.path.isfile(g)), None)


def approval(item, mp4_path):
    """(True, message) only if Maryam approved this exact file in the command room. Everything else is a no."""
    gate = gate_path()
    if not gate:
        return False, "NOT_APPROVED NO_GATE: solonovate-studio/video-standards/upload_gate.mjs was not found."
    if not os.path.isfile(mp4_path):
        return False, f"NOT_APPROVED NO_FILE: {mp4_path}"
    try:
        run = subprocess.run(
            ["node", gate, "dour-nl", item["slug"], os.path.abspath(mp4_path)],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=180,
        )
    except (OSError, subprocess.SubprocessError) as e:
        return False, f"NOT_APPROVED GATE_ERROR: {e}"
    ok = run.returncode == 0 and run.stdout.startswith("APPROVED ")
    return ok, (run.stdout if ok else run.stderr or run.stdout or "NOT_APPROVED: no answer from the gate").strip()


def require_approval(item, mp4_path):
    ok, msg = approval(item, mp4_path)
    if not ok:
        raise NotApproved(msg)
    return msg


def sha_of(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def load_client_config():
    if not os.path.exists(CLIENT_SECRET_PATH):
        raise SystemExit(
            f"Missing OAuth client file: {CLIENT_SECRET_PATH}\n"
            "Download your Desktop OAuth client JSON from Google Cloud Console and save it there."
        )
    raw = json.load(open(CLIENT_SECRET_PATH, encoding="utf-8"))
    cfg = raw.get("installed") or raw.get("web")
    if not cfg:
        raise SystemExit("Invalid client_secret.json format (expected 'installed' or 'web' key).")
    return cfg


def http_json(url, data=None, headers=None, method=None):
    hdrs = dict(headers or {})
    body = None
    if data is not None:
        if isinstance(data, bytes):
            body = data
        elif isinstance(data, dict) and hdrs.get("Content-Type") == "application/x-www-form-urlencoded":
            body = urllib.parse.urlencode(data).encode("utf-8")
        else:
            body = json.dumps(data, ensure_ascii=False).encode("utf-8")
            hdrs.setdefault("Content-Type", "application/json; charset=utf-8")
    req = urllib.request.Request(url, data=body, headers=hdrs, method=method or ("POST" if body is not None else "GET"))
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            txt = resp.read().decode("utf-8", "replace")
            return resp.status, resp.headers, (json.loads(txt) if txt.strip() else {})
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", "replace")
        raise RuntimeError(f"HTTP {e.code} on {url}: {err_body}") from e


def verify_channel(access_token, strict=True):
    _, _, data = http_json(
        "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    items = data.get("items") or []
    if not items:
        raise SystemExit("No YouTube channel found on the authenticated Google account.")
    c = items[0]
    cid = c.get("id", "")
    sn = c.get("snippet", {})
    label = f"{sn.get('title')} ({sn.get('customUrl')}) [id={cid}]"
    if strict and cid != EXPECTED_CHANNEL_ID:
        raise SystemExit(
            f"SAFETY ABORT: Authenticated channel is {label}, NOT @dour_nl ({EXPECTED_CHANNEL_ID})!\n"
            f"Re-run `python youtube/youtube_auto_upload.py --auth` and pick the 'دور: هلندی' (@dour_nl) channel."
        )
    return label, c


def video_state(access_token, vid):
    _, _, data = http_json(
        f"https://www.googleapis.com/youtube/v3/videos?part=status&id={vid}",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    items = data.get("items") or []
    return items[0] if items else None


def run_oauth_login():
    os.makedirs(SECRETS_DIR, exist_ok=True)
    cfg = load_client_config()
    code_holder = {"code": None, "error": None}

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if "code" in qs:
                code_holder["code"] = qs["code"][0]
                msg = (
                    "<html dir='rtl'><body style='font-family:Tahoma,sans-serif;padding:40px;text-align:center'>"
                    "<h2>اتصال مستقیم کانال یوتیوب «دور: هلندی» (@dour_nl) انجام شد!</h2>"
                    "<p>می‌توانید این تب را ببندید.</p></body></html>"
                )
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.end_headers()
                self.wfile.write(msg.encode("utf-8"))
            else:
                code_holder["error"] = qs.get("error", ["unknown"])[0]
                self.send_response(400)
                self.end_headers()
                self.wfile.write(b"Authorization failed.")

        def log_message(self, *args):
            pass

    with socketserver.TCPServer(("127.0.0.1", 0), Handler) as httpd:
        port = httpd.server_address[1]
        redirect_uri = f"http://127.0.0.1:{port}"
        auth_params = {
            "client_id": cfg["client_id"],
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": " ".join(SCOPES),
            "access_type": "offline",
            "prompt": "consent select_account",
        }
        auth_url = cfg["auth_uri"] + "?" + urllib.parse.urlencode(auth_params)
        print("Opening Google OAuth authorization for @dour_nl in browser...")
        print("AUTH_URL:", auth_url)
        webbrowser.open(auth_url)
        httpd.timeout = 300
        while code_holder["code"] is None and code_holder["error"] is None:
            httpd.handle_request()

    if code_holder["error"] or not code_holder["code"]:
        raise SystemExit(f"OAuth failed: {code_holder['error']}")

    _, _, tok = http_json(
        cfg["token_uri"],
        data={
            "code": code_holder["code"],
            "client_id": cfg["client_id"],
            "client_secret": cfg["client_secret"],
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
        },
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    label, _ = verify_channel(tok["access_token"], strict=True)
    tok["obtained_at"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    tok["channel_id"] = EXPECTED_CHANNEL_ID
    json.dump(tok, open(TOKEN_PATH, "w", encoding="utf-8"), indent=2)
    print(f"Saved @dour_nl OAuth token to {TOKEN_PATH}")
    print("Connected YouTube Channel:", label)


def get_access_token():
    cfg = load_client_config()
    if not os.path.exists(TOKEN_PATH):
        raise SystemExit(
            f"Not authenticated for @dour_nl yet ({TOKEN_PATH} missing).\n"
            "Run: python youtube/youtube_auto_upload.py --auth"
        )
    tok = json.load(open(TOKEN_PATH, encoding="utf-8"))
    refresh_token = tok.get("refresh_token")
    if not refresh_token:
        raise SystemExit("No refresh_token stored. Re-run with --auth.")
    _, _, fresh = http_json(
        cfg["token_uri"],
        data={
            "client_id": cfg["client_id"],
            "client_secret": cfg["client_secret"],
            "refresh_token": refresh_token,
            "grant_type": "refresh_token",
        },
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    tok["access_token"] = fresh["access_token"]
    tok["refreshed_at"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
    json.dump(tok, open(TOKEN_PATH, "w", encoding="utf-8"), indent=2)
    return tok["access_token"]


def resolve_playlist_id(q, item):
    if item.get("playlistId"):
        return item["playlistId"]
    pk = item.get("playlistKey", "")
    pl = (q.get("playlists") or {}).get(pk) or {}
    return pl.get("id") or PLAYLIST_IDS.get(pk, "")


def resolve_mp4_path(item):
    return os.path.join(FILM_DIR, f"{item['slug']}.mp4")


def release(access_token, mp4_path, item, privacy="public", publish_at=""):
    """Publish or schedule an APPROVED film. If this exact file already sits on YouTube as a private video,
    only its status changes; otherwise a fresh file is uploaded and any older private copy stays untouched."""
    vid = item.get("youtubeVideoId")
    if not vid:
        return upload_mp4(access_token, mp4_path, item, privacy, publish_at)
    print("GATE:", require_approval(item, mp4_path))
    live = video_state(access_token, vid)
    st = (live or {}).get("status") or {}
    if st.get("privacyStatus") == "public" or st.get("publishAt"):
        raise RuntimeError(f"{item['slug']}: {vid} is already public or scheduled on YouTube. Fix the queue first; nothing was uploaded.")
    if not live or item.get("uploadedSha256") != sha_of(mp4_path):
        res = upload_mp4(access_token, mp4_path, item, privacy, publish_at)
        if live and res.get("id"):
            item.setdefault("oldPrivateIds", []).append(vid)
        return res
    new = {k: st[k] for k in ("embeddable", "license", "publicStatsViewable", "selfDeclaredMadeForKids", "containsSyntheticMedia") if k in st}
    new["privacyStatus"] = "private" if publish_at else privacy
    if publish_at:
        new["publishAt"] = publish_at
    _, _, res = http_json(
        "https://www.googleapis.com/youtube/v3/videos?part=status",
        data={"id": vid, "status": new},
        headers={"Authorization": f"Bearer {access_token}"},
        method="PUT",
    )
    return res


def upload_mp4(access_token, mp4_path, item, privacy="public", publish_at=""):
    print("GATE:", require_approval(item, mp4_path))
    file_size = os.path.getsize(mp4_path)
    status_obj = {
        "privacyStatus": "private" if publish_at else privacy,
        "embeddable": True,
        "publicStatsViewable": True,
        "selfDeclaredMadeForKids": False,
    }
    if publish_at:
        status_obj["publishAt"] = publish_at
    meta = {
        "snippet": {
            "title": item["title"][:100],
            "description": item["description"][:4950],
            "tags": item.get("tags", [])[:15],
            "categoryId": str(item.get("categoryId", "27")),
            "defaultLanguage": item.get("language", "fa"),
            "defaultAudioLanguage": item.get("language", "fa"),
        },
        "status": status_obj,
    }
    init_url = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status"
    _, hdrs, _ = http_json(
        init_url,
        data=meta,
        headers={
            "Authorization": f"Bearer {access_token}",
            "X-Upload-Content-Length": str(file_size),
            "X-Upload-Content-Type": "video/mp4",
        },
    )
    upload_url = hdrs.get("Location") or hdrs.get("location")
    if not upload_url:
        raise RuntimeError("No resumable upload Location header returned by YouTube.")

    video_bytes = open(mp4_path, "rb").read()
    req = urllib.request.Request(
        upload_url,
        data=video_bytes,
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "video/mp4",
            "Content-Length": str(file_size),
        },
        method="PUT",
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as resp:
            result = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Upload PUT HTTP {e.code}: {e.read().decode('utf-8', 'replace')}") from e
    return result


def mark_released(item, vid, mp4_path, publish_at=""):
    if publish_at:
        item["status"], item["scheduledFor"] = "scheduled", publish_at
    else:
        item["status"], item["publishedAt"] = "published", datetime.datetime.now(datetime.timezone.utc).isoformat()
    item["youtubeVideoId"], item["youtubeUrl"] = vid, f"https://youtube.com/shorts/{vid}"
    item["layout"], item["uploadedSha256"] = LAYOUT, sha_of(mp4_path)
    for k in ("onYoutube", "holdReason", "wasScheduledFor"):
        item.pop(k, None)


def add_to_playlist(access_token, playlist_id, video_id):
    if not playlist_id or not video_id:
        return None
    _, _, res = http_json(
        "https://www.googleapis.com/youtube/v3/playlistItems?part=snippet",
        data={
            "snippet": {
                "playlistId": playlist_id,
                "resourceId": {"kind": "youtube#video", "videoId": video_id},
            }
        },
        headers={"Authorization": f"Bearer {access_token}"},
    )
    return res


def sync_description(access_token, item, apply=False):
    vid = item.get("youtubeVideoId")
    if not vid:
        raise SystemExit(f"{item['slug']} has no youtubeVideoId yet.")
    auth = {"Authorization": f"Bearer {access_token}"}
    url = "https://www.googleapis.com/youtube/v3/videos?part=snippet"
    _, _, got = http_json(f"{url}&id={vid}", headers=auth)
    if not got.get("items"):
        raise SystemExit(f"Video {vid} not found on @dour_nl.")
    old = got["items"][0]["snippet"]
    new = {k: old[k] for k in ("title", "categoryId", "tags", "defaultLanguage", "defaultAudioLanguage") if k in old}
    new["description"] = item["description"][:4950]
    print("OLD DESCRIPTION:\n" + old.get("description", "") + "\n\nNEW DESCRIPTION:\n" + new["description"])
    if old.get("description", "").strip() == new["description"].strip():
        print("ALREADY_UP_TO_DATE")
    elif not apply:
        print("DRY_RUN_OK (add --apply to write it to YouTube).")
    else:
        http_json(url, data={"id": vid, "snippet": new}, headers=auth, method="PUT")
        print(f"DESCRIPTION_UPDATED: https://youtube.com/shorts/{vid}")


def pick_next(queue_data, want_slug=None, exclude_slugs=None, only_approved=False):
    exclude = set(exclude_slugs or ())
    for it in queue_data.get("items", []):
        if want_slug:
            if it.get("slug") == want_slug:
                return it
        elif it.get("status") in ("queued", "draft") and it.get("slug") not in exclude:
            mp4 = resolve_mp4_path(it)
            if not os.path.exists(mp4):
                continue
            if only_approved:
                ok, msg = approval(it, mp4)
                if not ok:
                    print(f"SKIP_NOT_APPROVED: {it['slug']} -> {msg}")
                    continue
            return it
    return None


def slots_for_day(day_date, slots_per_day="auto"):
    if str(slots_per_day) == "2":
        return SLOTS_2_UTC
    if str(slots_per_day) == "3":
        return SLOTS_3_UTC
    return SLOTS_3_UTC if day_date >= WEEK2_RAMP_DATE else SLOTS_2_UTC


def is_active_slot_now(slots_per_day="auto", now_utc=None, tolerance_minutes=75):
    now_utc = now_utc or datetime.datetime.now(datetime.timezone.utc)
    today_slots = slots_for_day(now_utc.date(), slots_per_day)
    for hh, mm in today_slots:
        slot_dt = datetime.datetime(now_utc.year, now_utc.month, now_utc.day, hh, mm, 0, tzinfo=datetime.timezone.utc)
        if abs((now_utc - slot_dt).total_seconds()) <= tolerance_minutes * 60:
            return True, slot_dt
    return False, None


def has_item_near_slot(queue_data, slot_dt, window_seconds=7200):
    for it in queue_data.get("items", []):
        ts_str = it.get("scheduledFor") or it.get("publishedAt")
        if it.get("status") not in ("published", "scheduled") or not ts_str:
            continue
        try:
            dt = datetime.datetime.fromisoformat(ts_str.replace("Z", "+00:00")).astimezone(datetime.timezone.utc)
            if abs((slot_dt - dt).total_seconds()) < window_seconds:
                return it
        except Exception:
            pass
    return None


def compute_open_slots(queue_data, buffer_days=7, slots_per_day="auto"):
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    occupied = []
    for it in queue_data.get("items", []):
        ts_str = it.get("scheduledFor") or it.get("publishedAt")
        if it.get("status") not in ("published", "scheduled") or not ts_str:
            continue
        try:
            dt = datetime.datetime.fromisoformat(ts_str.replace("Z", "+00:00")).astimezone(datetime.timezone.utc)
            occupied.append(dt)
        except Exception:
            pass

    open_slots = []
    for day_offset in range(0, buffer_days + 1):
        day = (now_utc + datetime.timedelta(days=day_offset)).date()
        for hh, mm in slots_for_day(day, slots_per_day):
            slot_dt = datetime.datetime(day.year, day.month, day.day, hh, mm, 0, tzinfo=datetime.timezone.utc)
            if slot_dt <= now_utc + datetime.timedelta(minutes=20):
                continue
            if any(abs((slot_dt - occ).total_seconds()) < 7200 for occ in occupied):
                continue
            open_slots.append(slot_dt.strftime("%Y-%m-%dT%H:%M:%SZ"))
    return open_slots


def sync_elapsed_scheduled(q):
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    changed = False
    for it in q.get("items", []):
        if it.get("status") == "scheduled" and it.get("scheduledFor"):
            try:
                dt = datetime.datetime.fromisoformat(it["scheduledFor"].replace("Z", "+00:00")).astimezone(datetime.timezone.utc)
                if dt <= now_utc:
                    it["status"] = "published"
                    it.setdefault("publishedAt", it["scheduledFor"])
                    changed = True
            except Exception:
                pass
    if changed:
        save_queue(q)
    return changed


def save_queue(q):
    json.dump(q, open(QUEUE_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)


def run_report(q, days=7):
    token = get_access_token()
    label, ch = verify_channel(token, strict=True)
    auth = {"Authorization": f"Bearer {token}"}
    stats = ch.get("statistics", {})

    video_items = [it for it in q.get("items", []) if it.get("youtubeVideoId")]
    vids = [it["youtubeVideoId"] for it in video_items]
    videos_out = []
    if vids:
        _, _, vdata = http_json(
            "https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails,status&id=" + ",".join(vids),
            headers=auth,
        )
        by_id = {x["id"]: x for x in vdata.get("items", [])}
        for it in video_items:
            vid = it["youtubeVideoId"]
            v = by_id.get(vid, {})
            st = v.get("statistics", {})
            sn = v.get("snippet", {})
            comments = []
            try:
                _, _, cdata = http_json(
                    f"https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId={vid}&maxResults=20&order=time",
                    headers=auth,
                )
                for th in cdata.get("items", []):
                    top = (th.get("snippet") or {}).get("topLevelComment", {}).get("snippet", {})
                    comments.append({
                        "author": top.get("authorDisplayName"),
                        "text": top.get("textOriginal") or top.get("textDisplay"),
                        "publishedAt": top.get("publishedAt"),
                        "likeCount": top.get("likeCount", 0),
                    })
            except Exception:
                pass
            videos_out.append({
                "id": it.get("slug") or it.get("id"),
                "youtubeVideoId": vid,
                "title": sn.get("title") or it.get("title"),
                "publishedAt": sn.get("publishedAt") or it.get("publishedAt"),
                "duration": (v.get("contentDetails") or {}).get("duration"),
                "privacyStatus": (v.get("status") or {}).get("privacyStatus"),
                "publishAt": (v.get("status") or {}).get("publishAt"),
                "playlistKey": it.get("playlistKey"),
                "playlistId": resolve_playlist_id(q, it),
                "views": int(st.get("viewCount", 0)),
                "likes": int(st.get("likeCount", 0)),
                "comments": int(st.get("commentCount", 0)),
                "newComments": comments,
            })

    playlists_out = {}
    for pk, meta in (q.get("playlists") or {}).items():
        pid = meta.get("id") or PLAYLIST_IDS.get(pk)
        pl_vids = []
        try:
            _, _, pdata = http_json(
                f"https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId={pid}&maxResults=50",
                headers=auth,
            )
            pl_vids = [x["contentDetails"]["videoId"] for x in pdata.get("items", []) if "contentDetails" in x]
        except Exception:
            pass
        playlists_out[pk] = {
            "id": pid,
            "title": meta.get("title"),
            "itemCount": len(pl_vids),
            "videoIds": pl_vids,
        }

    analytics = {}
    end_d = datetime.date.today().isoformat()
    start_d = (datetime.date.today() - datetime.timedelta(days=max(1, days))).isoformat()
    try:
        a_url = (
            "https://youtubeanalytics.googleapis.com/v2/reports"
            f"?ids=channel==MINE&startDate={start_d}&endDate={end_d}"
            "&dimensions=video&metrics=views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,shares,subscribersGained"
            "&sort=-views&maxResults=50"
        )
        _, _, adata = http_json(a_url, headers=auth)
        cols = [c["name"] for c in adata.get("columnHeaders", [])]
        analytics = {
            "startDate": start_d,
            "endDate": end_d,
            "rows": [dict(zip(cols, row)) for row in adata.get("rows", [])],
        }
    except Exception as ex:
        analytics = {"error": str(ex)}

    report = {
        "collectedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "channel": label,
        "channelId": EXPECTED_CHANNEL_ID,
        "channelStats": {
            "viewCount": int(stats.get("viewCount", 0)),
            "subscriberCount": int(stats.get("subscriberCount", 0)),
            "videoCount": int(stats.get("videoCount", 0)),
        },
        "videos": videos_out,
        "playlists": playlists_out,
        "analytics": analytics,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))


def run_fill_buffer(q, buffer_days, slots_per_day, max_uploads, dry_run):
    open_slots = compute_open_slots(q, buffer_days=buffer_days, slots_per_day=slots_per_day)
    if not open_slots:
        print(f"BUFFER_FULL: All slots for the next {buffer_days} days ({slots_per_day}/day) are already scheduled!")
        return

    token = get_access_token()
    label, _ = verify_channel(token, strict=True)
    print(f"Channel verified: {label}")
    print(f"Open slots in next {buffer_days} days ({slots_per_day}/day): {len(open_slots)} | cap this run: {max_uploads}")

    planned = []
    used = set()
    for slot in open_slots[:max_uploads]:
        it = pick_next(q, exclude_slugs=used, only_approved=True)
        if not it:
            break
        used.add(it["slug"])
        planned.append((slot, it))

    if not planned:
        print("NO_APPROVED_VIDEO: Leaving open slots empty per V50 (waiting for Maryam's approval in the Command Room).")
        return

    for slot, it in planned:
        mb = round(os.path.getsize(resolve_mp4_path(it)) / 1024 / 1024, 2)
        print(f"  -> {slot} | [{it.get('playlistKey'):15s}] {it['slug']} ({mb} MB) | {it['title'][:60]}")

    if dry_run:
        print(f"DRY_RUN_OK: Would schedule {len(planned)} approved video(s).")
        return

    uploaded = 0
    for slot, it in planned:
        mp4_path = resolve_mp4_path(it)
        try:
            res = release(token, mp4_path, it, privacy="private", publish_at=slot)
        except NotApproved as e:
            print(f"NOT_APPROVED_SKIP: {it['slug']} -> {e}")
            continue
        except RuntimeError as e:
            if any(k in str(e) for k in ("quotaExceeded", "uploadLimitExceeded", "HTTP 429")):
                print(f"QUOTA_OR_RATE_LIMIT_STOP after {uploaded} upload(s): {e}")
                break
            raise
        vid = res.get("id")
        if not vid:
            raise RuntimeError(f"Release response missing video id: {res}")
        short_url = f"https://youtube.com/shorts/{vid}"
        print(f"SCHEDULED_OK: {it['slug']} -> {short_url} for {slot}")
        pid = resolve_playlist_id(q, it)
        if pid:
            try:
                add_to_playlist(token, pid, vid)
                print(f"  PLAYLIST_ADDED: {it.get('playlistKey')} ({pid})")
            except Exception as ex:
                print(f"  WARN_PLAYLIST: {ex}")
        mark_released(it, vid, mp4_path, publish_at=slot)
        save_queue(q)
        uploaded += 1
    print(f"BUFFER_DONE: uploaded_this_run={uploaded}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--auth", action="store_true", help="One-time OAuth browser login for @dour_nl")
    ap.add_argument("--dry-run", action="store_true", help="Verify @dour_nl auth and preview next upload")
    ap.add_argument("--next", action="store_true", help="Upload next approved queued Short and add to playlist")
    ap.add_argument("--respect-cadence", action="store_true", help="Only publish on active Week1(2/day)/Week2+(3/day) empty slots")
    ap.add_argument("--slug", default="", help="Upload a specific approved queued slug")
    ap.add_argument("--privacy", default="public", choices=["public", "unlisted", "private"])
    ap.add_argument("--publish-at", default="", help="Optional ISO-8601 UTC publishAt time")
    ap.add_argument("--fill-buffer", type=int, default=0, help="Schedule approved videos into open slots for next N days")
    ap.add_argument("--slots-per-day", default="auto", choices=["auto", "2", "3"])
    ap.add_argument("--max-uploads", type=int, default=5)
    ap.add_argument("--report", action="store_true", help="Fetch direct YouTube Data + Analytics JSON report")
    ap.add_argument("--days", type=int, default=7, help="Lookback days for --report analytics")
    ap.add_argument("--sync-description", default="", metavar="SLUG")
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    if args.auth:
        run_oauth_login()
        return

    q = json.load(open(QUEUE_PATH, encoding="utf-8"))
    sync_elapsed_scheduled(q)
    if args.report:
        run_report(q, days=args.days)
        return
    if args.sync_description:
        item = pick_next(q, args.sync_description)
        if not item:
            raise SystemExit(f"No such slug in queue: {args.sync_description}")
        token = get_access_token()
        verify_channel(token, strict=True)
        sync_description(token, item, args.apply)
        return
    if args.fill_buffer > 0:
        run_fill_buffer(q, args.fill_buffer, args.slots_per_day, args.max_uploads, args.dry_run)
        return

    if args.next and args.respect_cadence:
        active, slot_dt = is_active_slot_now(args.slots_per_day)
        if not active:
            today = datetime.datetime.now(datetime.timezone.utc).date()
            cadence = 3 if today >= WEEK2_RAMP_DATE else 2
            print(f"SKIP_OFF_CADENCE: Today ({today}) cadence is {cadence}/day; current hour is not an active slot.")
            return
        existing = has_item_near_slot(q, slot_dt)
        if existing:
            print(f"SKIP_SLOT_OCCUPIED: Slot {slot_dt.strftime('%Y-%m-%dT%H:%M:%SZ')} already covered by {existing.get('slug')} ({existing.get('status')}).")
            return

    item = pick_next(q, args.slug or None, only_approved=(not args.slug and not args.dry_run))
    if not item:
        print("NO_APPROVED_VIDEO: Leaving slot empty per V50 (no approved queued MP4 ready).")
        return

    mp4_path = resolve_mp4_path(item)
    if not os.path.exists(mp4_path):
        raise SystemExit(f"Missing MP4 file: {mp4_path}")

    ok_gate, gate_msg = approval(item, mp4_path)
    print(f"GATE_CHECK: {gate_msg}")

    token = get_access_token()
    label, _ = verify_channel(token, strict=True)
    pid = resolve_playlist_id(q, item)
    print(f"Channel verified: {label}")
    print(f"Selected: {item['slug']} ({round(os.path.getsize(mp4_path)/1024/1024, 2)} MB)")
    print(f"Title: {item['title']}")
    print(f"Playlist: {item.get('playlistKey')} ({pid})")

    if args.dry_run or (not args.next and not args.slug):
        print("DRY_RUN_OK (pass --next to upload live when APPROVED).")
        return

    if not ok_gate:
        print(f"NOT_APPROVED: Leaving slot empty ({gate_msg}).")
        return

    res = release(token, mp4_path, item, privacy=args.privacy, publish_at=args.publish_at)
    vid = res.get("id")
    if not vid:
        raise RuntimeError(f"Release response missing video id: {res}")
    short_url = f"https://youtube.com/shorts/{vid}"
    actual_priv = (res.get("status") or {}).get("privacyStatus", args.privacy)
    print(f"UPLOADED_OK: {short_url} (privacy={actual_priv}, publishAt={args.publish_at or 'NOW'})")

    if pid:
        try:
            add_to_playlist(token, pid, vid)
            print(f"PLAYLIST_ADDED: {item.get('playlistKey')} ({pid})")
        except Exception as ex:
            print(f"WARN_PLAYLIST: {ex}")

    mark_released(item, vid, mp4_path, publish_at=args.publish_at)
    save_queue(q)
    print(f"QUEUE_UPDATED: {item['slug']} -> {item['status']}")


if __name__ == "__main__":
    main()
