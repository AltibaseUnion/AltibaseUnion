const byId = id => document.getElementById(id);
const message = text => byId("message").textContent = text;
const accept = ".html,.pdf,.png,.jpg,.jpeg,.gif,.webp";
byId("upload").accept = accept;
async function api(action, params = {}, file) {
  const response = await fetch("/api/share?" + new URLSearchParams({action, ...params}), {
    method:"POST", headers:{"X-Union-Share":"1"}, body:file
  });
  if (!response.ok) throw Error((await response.json()).error || "localhost로 접속하세요.");
  return action === "preview" ? response.blob() : response.json();
}
function run(fn) {
  return async () => {
    try { await fn(); } catch (error) { message(error.message); }
  };
}
async function upload(file, item) {
  if (!file) throw Error("파일을 선택하세요.");
  if (file.size > 25 * 1024 ** 2) throw Error("25 MiB를 초과합니다.");
  render(await api(item ? "replace" : "add", {name:file.name,id:item?.id || ""}, file));
  message("초안으로 저장했습니다. 검토 후 배포 대상에 포함하세요.");
}
const previews = [];
let snapshot;
function render(data) {
  snapshot = JSON.stringify(data);
  const {project, items} = data;
  for (const url of previews.splice(0)) URL.revokeObjectURL(url);
  byId("project").value = project;
  byId("rows").replaceChildren();
  byId("count").textContent = "전체 " + items.length + "건 · 배포 대상 " + items.filter(i => i.active).length + "건";
  for (const item of items) {
    const params = {id:item.id,blob:item.blob};
    const row = document.createElement("article");
    byId("rows").append(row);
    function append(tag, text) {
      const el = document.createElement(tag);
      el.textContent = text;
      row.append(el);
      return el;
    }
    function button(text, fn) { append("button", text).onclick = run(fn); }
    append("strong", item.name + (item.active ? " · 배포 대상" : " · 배포 제외"));
    const url = project && "https://" + project + ".pages.dev/" + item.id + "/" + (item.ext === "html" ? "" : item.file);
    append("p", url || "주소 설정 필요");
    button("미리보기", async () => {
      const existing = row.querySelector("iframe, a[download], a.pdf-preview");
      if (existing) return existing.remove();
      const src = URL.createObjectURL(await api("preview", params));
      previews.push(src);
      if (item.ext === "pdf") {
        const link = append("a", "PDF 열기");
        link.className = "pdf-preview";
        link.href = src;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      } else {
        const frame = append("iframe", "");
        frame.title = item.name;
        frame.sandbox = "allow-scripts";
        frame.src = src;
      }
    });
    button(item.active ? "공유 중단 예약" : "검토 완료 · 배포 포함", async () => {
      if (!confirm(item.name + "의 다음 배포 포함 여부를 변경할까요?")) return;
      render(await api(item.active ? "stop" : "enable", params));
      message("배포 대상 변경 완료. 운영 반영에는 전체 재배포가 필요합니다.");
    });
    button("파일 교체", () => {
      const picker = document.createElement("input");
      picker.type = "file";
      picker.accept = "." + item.ext;
      picker.onchange = run(() => upload(picker.files[0], item));
      picker.click();
    });
    if (url) button("운영 주소 열기", () => {
      window.open(url, "_blank", "noopener,noreferrer");
      message(item.active ? "배포한 최신 내용인지 확인하세요." :
        "중단한 주소는 404가 표시되어야 합니다. 이전 자료가 열리면 캐시와 배포 상태를 확인하세요.");
    });
    if (url && item.active) button("링크 복사", async () => {
      await navigator.clipboard.writeText(url);
      message("복사했습니다. 배포 후 실제 주소를 확인하세요.");
    });
  }
}
byId("add").onclick = run(async () => {
  await upload(byId("upload").files[0]);
  byId("upload").value = "";
});
byId("save").onclick = run(async () => {
  render(await api("project", {project:byId("project").value.trim()}));
  message("주소를 저장했습니다. 기존 링크 복사 전 도메인을 확인하세요.");
});
byId("export").onclick = run(async () => {
  const {folder} = await api("export");
  message("업로드할 폴더 · " + folder);
});
byId("deploy").onclick = run(async () => {
  const {items, project} = JSON.parse(snapshot);
  if (project !== "altibaseunion-share" || byId("project").value !== project)
    throw Error("자동 배포에는 altibaseunion-share 주소를 저장하세요.");
  const count = items.filter(i => i.active).length;
  if (!confirm("altibaseunion-share.pages.dev 전체를 교체합니다. 배포 " + count +
    "건, 제외 " + (items.length-count) + "건. 목록에 없는 자료도 운영 주소에서 사라집니다. 계속할까요?")) return;
  if (!count && prompt("모든 운영 자료를 내립니다. 확인하려면 전체 중단을 입력하세요.") !== "전체 중단") return;
  byId("deploy").disabled = true;
  message("전체 배포 중입니다. 창을 닫지 마세요.");
  try {
    await api("deploy", {}, snapshot);
    message("Cloudflare 배포 완료 · 반영 후 링크를 새 창에서 확인하세요. 과거 배포 주소는 별도로 관리하세요.");
  } finally {
    byId("deploy").disabled = false;
  }
});
await run(async () => render(await api("list")))();
