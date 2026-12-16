(() => {
const find = selector => document.querySelector(selector);
const dialog = find("#miniature");
const view = find("#mini-view");
const actions = find("#mini-actions");
const status = find("#mini-status");
let session;
let loading;
let reading = false;

// Classic scripts also work when index.html is opened directly via file://.
function loadModels() {
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "vendor/web/keyi-scenes.min.js?v=10";
      script.onload = () => window.KeyiScenes?.mount
        ? resolve(window.KeyiScenes)
        : reject(new Error("3D bundle did not initialize"));
      script.onerror = () => reject(new Error("Could not load " + script.src));
      document.head.append(script);
    }).catch(error => {
      loading = null;
      throw error;
    });
  }
  return loading;
}

function releaseScene() {
  reading = false;
  session?.abort();
  session = null;
  view.replaceChildren();
}
function closeScene() {
  dialog.close();
  releaseScene();
}
find("#mini-close").onclick = closeScene;
dialog.onclose = () => {
  // A queued close event may arrive after the next showModal().
  if (!dialog.open && !reading) releaseScene();
};

find("#explore").onclick = async () => {
  if (dialog.open) return;
  if (session) releaseScene();
  const night = document.body.classList.contains("dark");
  const stamps=find("#moon-stamps");
  stamps.hidden=!night;
  const controller = session = new AbortController();
  const { signal } = controller;
  view.dataset.place = night ? "stage" : "room";
  actions.querySelector('[data-action="reset"]').textContent = night ? "舞台" : "全景";
  for (const action of ["gate","stairs","shore","next"]) actions.querySelector(`[data-action="${action}"]`).hidden = !night;
  find("#mini-title").textContent = night ? "月读 · 水上舞台" : "彩叶家 · 一居室";
  const roomViews = ["living","kitchen","shelf","closet","entry","bath"];
  const presets = ["reset",...roomViews,"gate","stairs","shore"];
  for (const action of roomViews) {
    actions.querySelector(`[data-action="${action}"]`).hidden = night;
  }
  status.textContent = "正在搭建场景…";
  actions.hidden = true;
  dialog.showModal();
  const fail = (message) => {
    controller.abort();
    view.replaceChildren();
    actions.hidden = true;
    status.textContent = typeof message === "string" ? message : "无法启动 3D，请检查浏览器是否支持 WebGL 2 和硬件加速。";
  };
  let loaded = false;
  try {
    const { mount } = await loadModels();
    loaded = true;
    if (signal.aborted || !dialog.open) return;
    const light = actions.querySelector('[data-action="light"]');
    const lamp = find("#room-lamp");
    const lit = () => lamp.getAttribute("aria-pressed") === "true";
    const label = () => light.textContent = night ? "点亮舞台" : lit() ? "关灯" : "开灯";
    label();
    actions.hidden = false;
    const hint = night ? "WASD / 摇杆漫游 · 拖动环视 · 点彩色灯笼收集灯印" : "WASD / 方向键或左下摇杆移动 · 拖动环视";
    status.textContent = hint;
    let notice;
    function notify(message) {
      clearTimeout(notice);
      status.textContent = message;
      notice = setTimeout(() => { status.textContent = hint; }, 2600);
    }
    signal.addEventListener("abort", () => clearTimeout(notice), {once:true});
    if(night)stamps.addEventListener("click",()=>notify(window.MoonFestival.hint()),{signal});
    function activate(target) {
      if(night && target.startsWith("drum")){
        window.MoonFestival.drum(Number(target.at(-1)));
        notify(target==="drum0"?"咚！ · 左鼓":"咚！ · 右鼓");
        control("show");
        return;
      }
      if(night && target.startsWith("seal")){
        const i=Number(target.slice(-1));
        control("seal",i);
        notify(window.MoonFestival.collect(i));
        return;
      }
      if (target === "light" && !night) {
        lamp.click();
        label();
        control("lamp", lit());
      } else if (night) {
        if (view.dataset.place !== "stage") actions.querySelector('[data-action="reset"]').click();
        control("show");
        window.MoonFestival.encore();
        light.textContent = "重放灯光";
      } else if (target === "ac") {
        find("#ac-message").showModal();
      } else if (target === "sinkCabinet") {
        const open=control(target);
        notify(open===null?"往后退一步，给柜门留点空间":open?"点柜门或柜子里面关上":"柜门已关好");
      } else if (target === "bathDoor") {
        const open=control(target);
        notify(open===null?"往旁边让一让，再开关门":open?"可以走进浴室了 · 点门框关门":"浴室门已关好");
      } else if (target === "wardrobe") {
        notify(control(target) ? "点衣服取出查看 · 点滑门关上衣柜" : "衣柜已关好");
      } else if (target.startsWith("outfit")) {
        const clothes=["彩叶的水手服","彩叶的向日葵浴衣","辉夜的黑 T 恤"];
        notify(control(target) ? clothes[Number(target.slice(-1))]+" · 再点一下挂回去" : "已挂回衣柜");
      } else if (target === "tap" || target === "bathTap") {
        notify(control(target) ? "哗啦啦……再点一下关水" : "水龙头已关好");
      } else {
        const object = find(target);
        // The existing home panel can be stacked above this native dialog.
        if (object.hash) location.hash = object.hash;
        else if (target === "#room-fan") {
          object.click();
          const on = object.getAttribute("aria-pressed") === "true";
          control("fan", on);
          notify(on ? "风扇已开启" : "风扇已关闭");
        } else if (target === "#room-meal") {
          object.click();
          control("meal");
          notify("第一次一起吃饭");
        }
      }
    }
    const control = mount(view, night, lit(), signal, activate, fail);
    find("#ac-message button").addEventListener("click",()=>{
      if(find("#room-fan").getAttribute("aria-pressed")==="false")activate("#room-fan");
    },{signal});
    // Full-page articles temporarily replace the modal. Keep the renderer alive.
    function syncReader() {
      if (document.body.classList.contains("reading-view")) {
        reading = true;
        if (dialog.open) dialog.close();
      } else if (reading) {
        reading = false;
        const panel = find("#scene-panel");
        const resumePanel = panel.open;
        if (resumePanel) panel.close();
        if (!dialog.open) dialog.showModal();
        if (resumePanel) panel.showModal();
        control("lamp",lit());
        label();
      }
    }
    window.addEventListener("hashchange", syncReader, {signal});
    const manager = new MutationObserver(() => {
      if (!find("#manager-modal").hidden || !find("#login-modal").hidden) closeScene();
    });
    for (const id of ["#manager-modal","#login-modal"]) manager.observe(find(id),{attributes:true,attributeFilter:["hidden"]});
    signal.addEventListener("abort",()=>manager.disconnect(),{once:true});
    function markView(action) {
      for (const button of actions.querySelectorAll("[data-action]")) {
        if (presets.includes(button.dataset.action)) {
          button.setAttribute("aria-pressed",button.dataset.action === action);
        }
      }
    }
    function showLandmark(){
      const place=view.dataset.place;
      markView(place==="stage"?"reset":place);
      find("#mini-title").textContent="月读 · "+({stage:"水上舞台",gate:"海上鸟居",stairs:"大阶梯",shore:"灯火水岸"})[place];
    }
    view.addEventListener("districtchange",showLandmark,{signal});
    markView(night?"reset":"living");
    actions.addEventListener("click", event => {
      let action = event.target.dataset.action;
      if (action === "next") action = ({gate:"stairs",stairs:"shore",shore:"reset",stage:"gate"})[view.dataset.place];
      if (presets.includes(action)) {
        markView(action);
        clearTimeout(notice);
        status.textContent = ({
          shelf:"点击上层书籍查看书单 · 点击下层影碟查看片单",
          closet:"点一下滑门，看看衣柜里的衣服",
          kitchen:"点水槽下的柜门看看 · 水龙头和冰箱挂历也能点",
          entry:"点右侧黄色门进入浴室 · 左边隔墙后是洗衣机",
          bath:"点洗手台的水龙头开关水"
        })[action] || hint;
      }
      if (night && ["reset","gate","stairs","shore"].includes(action)) {
        status.textContent = hint;
        label();
      }
      if (action === "light") activate(action);
      else if (action) control(action);
      if(night)showLandmark();
    }, { signal });
    if (night) actions.querySelector('[data-action="gate"]').click();
  } catch (error) {
    console.warn("3D scene unavailable", error);
    if (!signal.aborted) fail(loaded ? undefined : "3D 文件加载失败，请检查网站文件是否完整，关闭后重试。");
  }
};
})();
