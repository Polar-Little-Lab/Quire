// Keep the select as the source of truth for values, form events and labels.
export function installChoices() {
  let active;
  function close() {
    if (!active) return;
    const { field, list, observer } = active;
    active = null;
    observer.disconnect();
    field.removeAttribute("aria-controls");
    field.removeAttribute("aria-activedescendant");
    field.setAttribute("aria-expanded", "false");
    list.remove();
  }
  function open(field) {
    close();
    if (field.disabled || !field.options.length) return;
    field.focus({ preventScroll: true });
    const list = document.createElement("div");
    list.className = "choiceList";
    list.id = "choicePopup";
    list.setAttribute("role", "listbox");
    const name =
      field.closest("label")?.firstChild?.textContent?.trim() ||
      field.getAttribute("aria-label") ||
      field.id;
    list.setAttribute("aria-label", name);
    field.setAttribute("aria-expanded", "true");
    field.setAttribute("aria-controls", list.id);
    const items = Array.from(field.options, (option, i) => {
      const item = document.createElement("div");
      item.id = "choiceRow" + i;
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(option.selected));
      item.setAttribute("aria-disabled", String(option.disabled));
      item.textContent = option.text;
      item.onmousedown = (e) => e.preventDefault();
      item.onclick = () => choose(i);
      list.append(item);
      return item;
    });
    let filter;
    if(field.id==="documentLanguage"){
      filter=document.createElement("input");
      filter.type="search";
      filter.placeholder="언어 검색";
      filter.setAttribute("aria-label","언어 검색");
      list.prepend(filter);
      const empty=document.createElement("small");
      empty.textContent="일치하는 언어가 없습니다.";empty.hidden=true;
      list.append(empty);
      items.forEach((row,i)=>{
        if(field.options[i].dataset.format){
          const hint=document.createElement("small");
          hint.textContent="정렬 지원";
          hint.setAttribute("aria-hidden","true");
          row.setAttribute("aria-label",row.textContent);row.append(hint);
        }
      });
      filter.oninput=()=>{
        const term=filter.value.trim().toLowerCase();
        items.forEach((row,i)=>row.hidden=!field.options[i].text.toLowerCase().includes(term));
        index=items.findIndex(row=>!row.hidden);
        items.forEach(row=>row.classList.remove("pointed"));
        empty.hidden=index!==-1;
        mark(index);list.scrollTop=0;
      };
    }
    const parent = field.closest("dialog") || document.body;
    parent.append(list);
    const r = field.getBoundingClientRect();
    const below = innerHeight - r.bottom - 14,
      above = r.top - 14;
    const up = below < Math.min(list.scrollHeight, 280) && above > below;
    const width = Math.min(innerWidth - 24, Math.max(160, r.width));
    list.style.width = width + "px";
    list.style.maxHeight =
      Math.min(280, Math.max(44, up ? above : below)) + "px";
    list.style.left =
      Math.max(12, Math.min(innerWidth - width - 12, r.left)) + "px";
    list.style.top = (up ? r.top - list.offsetHeight - 5 : r.bottom + 5) + "px";
    const observer = new MutationObserver(() => {
      if (!field.isConnected || !list.isConnected) close();
    });
    observer.observe(parent, { subtree: true, childList: true });
    let index = field.selectedIndex,
      prefix = "",
      last = 0;
    function mark(i) {
      if (!items[i] || items[i].hidden || field.options[i].disabled) return;
      items[index]?.classList.remove("pointed");
      index = i;
      const row = items[index];
      row.classList.add("pointed");
      field.setAttribute("aria-activedescendant", row.id);
      if (row.offsetTop < list.scrollTop+(filter?.offsetHeight||0)) list.scrollTop = row.offsetTop - 5-(filter?.offsetHeight||0);
      else if (
        row.offsetTop + row.offsetHeight >
        list.clientHeight + list.scrollTop
      )
        list.scrollTop =
          row.offsetTop + row.offsetHeight - list.clientHeight + 5;
    }
    function choose(i) {
      if (!items[i] || field.options[i].disabled) return;
      close();
      if (i === field.selectedIndex) return;
      field.selectedIndex = i;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function key(e) {
      const k = e.key;
      if(filter&&e.target===filter){
        if(e.isComposing||!["Tab","Escape","Enter","ArrowDown","ArrowUp"].includes(k))return;
        e.preventDefault();e.stopImmediatePropagation();
        if(k==="Escape"||k==="Tab"){close();field.focus();return}
        if(k==="Enter"){choose(index);return}
        const step=k==="ArrowDown"?1:-1;
        let dest=index+step;
        while(items[dest]?.hidden)dest+=step;
        mark(dest);return;
      }
      if (k === "Tab") {
        close();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (k === "Escape") return close();
      if (k === "Enter" || k === " ") return choose(index);
      if (k === "Home") return mark(0);
      if (k === "End") return mark(items.length - 1);
      if (k === "ArrowDown" || k === "ArrowUp")
        return mark(index + (k === "ArrowDown" ? 1 : -1));
      if (k.length === 1 && !e.metaKey && !e.ctrlKey) {
        const now = Date.now();
        prefix = (now - last > 700 ? "" : prefix) + k.toLowerCase();
        last = now;
        mark(
          items.findIndex((item) =>
            item.textContent.toLowerCase().startsWith(prefix),
          ),
        );
      }
    }
    active = { field, list, observer, key };
    mark(index);
    filter?.focus({preventScroll:true});
  }
  function fieldAt(e) {
    const field = e.target.closest("select");
    return field && !field.multiple && !field.disabled && field.size <= 1
      ? field
      : null;
  }
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (active?.list.contains(e.target)) return;
      if (active?.field !== e.target) close();
    },
    true,
  );
  window.addEventListener(
    "mousedown",
    (e) => {
      if (e.button === 0 && fieldAt(e)) e.preventDefault();
    },
    true,
  );
  window.addEventListener(
    "click",
    (e) => {
      const field = fieldAt(e);
      if (!field) return;
      e.preventDefault();
      if (active?.field === field) close();
      else open(field);
    },
    true,
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (active) return active.key(e);
      const field = fieldAt(e);
      if (
        field &&
        [" ", "Enter", "ArrowDown", "ArrowUp", "F4"].includes(e.key)
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        open(field);
      }
    },
    true,
  );
  window.addEventListener(
    "focusin",
    (e) => {
      if (active && active.field !== e.target&&!active.list.contains(e.target)) close();
    },
    true,
  );
  window.addEventListener(
    "scroll",
    (e) => {
      if (active && active.list !== e.target) close();
    },
    true,
  );
  window.addEventListener("resize", close);
  window.addEventListener("blur", close);
  document.addEventListener("close", close, true);
}
