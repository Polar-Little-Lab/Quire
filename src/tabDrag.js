// Hit-test the visible strips and editor bodies separately. A tab picker dialog
// can be the browser's event target even when the pointer is over an editor.
export function splitEdge(x,y) {
  const distances=[x,1-x,y,1-y];
  const closest=Math.min(...distances);
  return closest < 0.28 ? ["left","right","top","bottom"][distances.indexOf(closest)] : "right";
}

export function tabSlot(tabs,x,pinned) {
  const firstFree=tabs.findIndex(t=>!t.pin);
  const boundary=firstFree<0 ? tabs.length : firstFree;
  const hit=tabs.findIndex(t=>x<(t.left+t.right)/2);
  const slot=hit<0 ? tabs.length : hit;
  return pinned ? Math.min(boundary,slot) : Math.max(boundary,slot);
}

export function installTabDrag({resolve,move,report}) {
  let drag,highlight;
  function clear() {
    if(!highlight)return;
    delete highlight.dataset.edge;
    delete highlight.dataset.dropLabel;
    highlight.style.removeProperty("--insert-x");
    highlight=null;
  }
  function end() {
    clear();
    drag=null;
    document.body.classList.remove("draggingTab");
  }
  function target(e) {
    const x=e.clientX,y=e.clientY;
    const inside=r=>x>=r.left && x<r.right && y>=r.top && y<r.bottom;
    for (const pane of document.querySelectorAll("#edit .pane")) {
      if(!inside(pane.getBoundingClientRect())) continue;
      const index=Number(pane.dataset.pane);
      const strip=pane.querySelector(".tabs"),r=strip.getBoundingClientRect();
      if (inside(r)) {
        if (e.type==="dragover" && x<r.left+18) strip.scrollLeft-=18;
        else if(e.type==="dragover" && x>r.right-18) strip.scrollLeft+=18;
        const tabs=Array.from(strip.querySelectorAll(".tab"),el=>{
          const {left,right}=el.getBoundingClientRect();
          return {id:Number(el.dataset.doc),pin:el.hasAttribute("data-pinned"),left,right};
        });
        const slot=tabSlot(tabs,x,drag.d.pin);
        const at=tabs[slot]?.left ?? tabs.at(-1)?.right ?? r.left;
        return {el:strip,index,edge:"center",before:tabs[slot]?.id,
          marker:Math.max(2,Math.min(r.width-3,at-r.left))+strip.scrollLeft};
      }
      const canvas=pane.querySelector(".canvas"),box=canvas.getBoundingClientRect();
      if (!inside(box)) continue;
      const edge=splitEdge((x-box.left)/box.width,(y-box.top)/box.height);
      return {el:canvas,index,edge};
    }
  }
  document.addEventListener("dragstart",e=>{
    const row=e.target.closest("[data-doc]");
    if(!row || !e.dataTransfer)return;
    const pane=row.closest(".pane");
    drag=resolve(Number(row.dataset.doc),pane ? Number(pane.dataset.pane) : null);
    if(!drag)return;
    e.dataTransfer.setData("text/quire",String(drag.d.id));
    e.dataTransfer.effectAllowed="move";
    document.body.classList.add("draggingTab");
  });
  document.addEventListener("dragover",e=>{
    if(!drag) {
      if(e.dataTransfer.types.includes("Files"))e.preventDefault();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const zone=target(e);
    e.dataTransfer.dropEffect=zone?"move":"none";
    if (highlight!==zone?.el)clear();
    if(!zone)return;
    highlight=zone.el;
    if(zone.edge==="center") {
      highlight.style.setProperty("--insert-x",zone.marker+"px");
    } else {
      highlight.dataset.edge=zone.edge;
      highlight.dataset.dropLabel=({left:"왼쪽",right:"오른쪽",top:"위쪽",bottom:"아래쪽"})[zone.edge]+"에 분할";
    }
  },true);
  document.addEventListener("dragleave",e=>{
    if(!e.relatedTarget && !document.documentElement.matches(":hover"))clear();
  });
  document.addEventListener("dragend",end,true);
  document.addEventListener("drop",e=>{
    if(!drag)return;
    e.preventDefault();
    e.stopPropagation();
    const source=drag,zone=target(e);
    end();
    if(zone)try { move(source,zone); } catch(err){report(err)}
  },true);
}
