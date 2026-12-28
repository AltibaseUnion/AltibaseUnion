(() => {
  const repo = "https://api.github.com/repos/AltibaseUnion/AltibaseUnion";
  const runs = "https://github.com/AltibaseUnion/AltibaseUnion/actions/workflows/deploy.yml";
  const badge = document.getElementById("deployment");
  async function github(path) {
    const response = await fetch(repo + path, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("GitHub " + response.status);
    return response.json();
  }

  function show(label, url = runs, color = "#174ea6") {
    badge.textContent = label + " ↗";
    badge.href = url;
    badge.style.background = color;
  }

  let timer, generation = 0, pendingSince = 0, previous;
  async function refresh() {
    clearTimeout(timer);
    const current = ++generation;
    if (document.hidden) return;
    let delay = 120000;
    try {
      const { workflow_runs: [run] } = await github("/actions/workflows/deploy.yml/runs?branch=main&per_page=1");
      if (generation !== current) return;
      const time = new Date(run.updated_at).toLocaleString("ko-KR", {month:"numeric", day:"numeric", hour:"2-digit", minute:"2-digit"});
      badge.title = run.display_title;
      if (pendingSince && run.id === previous && Date.now() - pendingSince < 60000) {
        show("새 배포 대기 중");
        delay = 8000;
      } else {
        pendingSince = 0;
        previous = run.id;
        if (run.status !== "completed") {
          show("홈페이지 배포 중", run.html_url);
          delay = 10000;
        } else if (run.conclusion === "success") {
          show("최근 배포 완료 · " + time, "../", "#17634d");
        } else {
          show("배포 실패 · 오류 확인 · " + time, run.html_url, "#963832");
        }
      }
    } catch {
      if (generation === current) show("배포 상태 직접 확인");
    } finally {
      if (generation === current) timer = setTimeout(refresh, delay);
    }
  }
  document.addEventListener("visibilitychange", refresh);
  refresh();
  if (!window.CMS) return;
  for (const name of ["postPublish", "postUnpublish"]) {
    window.CMS.registerEventListener({ name, handler() {
      pendingSince = Date.now();
      show("새 배포 대기 중");
      clearTimeout(timer);
      generation++;
      timer = setTimeout(refresh, 3000);
    }});
  }

  // An editorial branch can still contain a file deleted on main.
  // Only files actually added or changed by the draft count as uploads.
  window.CMS.registerEventListener({ name: "prePublish", async handler({ entry }) {
    const data = entry.get("data");
    const urls = [data.get("thumbnail"), ...Array.from((data.get("body") || "").matchAll(/!\[[^\]]*\]\(([^\s)]+)/g), m => m[1])];
    const local = urls.filter(url => typeof url === "string" && /^\/AltibaseUnion\/(images|files)\//.test(url));
    if (!local.length) return;
    let missing;
    try {
      const paths = local.map(url => "public/" + decodeURIComponent(url.slice("/AltibaseUnion/".length)));
      const main = await github("/git/trees/main?recursive=1");
      if (main.truncated) throw new Error("Incomplete tree");
      const files = new Set(main.tree.filter(f => f.type === "blob").map(f => f.path));
      missing = paths.filter(path => !files.has(path));
      if (missing.length) {
        const branch = ["cms", entry.get("collection"), entry.get("slug")].map(encodeURIComponent).join("/");
        const diff = await github("/compare/main..." + branch);
        missing = missing.filter(path => !diff.files.some(f => f.filename === path && f.status !== "removed"));
      }
    } catch {
      if (window.confirm("이미지 확인에 실패했습니다. 이미지가 저장돼 있는지 직접 확인하셨다면 게시를 계속하시겠습니까?")) return;
      throw new Error("이미지 확인 후 다시 게시해 주세요.");
    }
    if (missing.length) {
      const message = "게시할 이미지가 없습니다. 다시 업로드하거나 글에서 제거해 주세요.\n" + missing.join("\n");
      window.alert(message);
      throw new Error(message);
    }
  }});
})();
