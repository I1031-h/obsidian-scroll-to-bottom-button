const { Plugin, MarkdownView, Notice } = require("obsidian");

module.exports = class ScrollToBottomButtonPlugin extends Plugin {
  async onload() {
    this.button = document.createElement("button");
    this.button.className = "scroll-to-bottom-button";
    this.button.type = "button";
    this.button.textContent = "↓";
    this.button.setAttribute("aria-label", "ノートの一番下へ移動");
    this.button.addEventListener("click", () => this.scrollToBottom());
    document.body.appendChild(this.button);

    this.addCommand({
      id: "scroll-to-bottom",
      name: "ノートの一番下へ移動",
      callback: () => this.scrollToBottom(),
    });

    this.updateVisibility = () => {
      const view = this.app.workspace.getActiveViewOfType(MarkdownView);
      const overlayOpen = document.querySelector(
        ".mobile-tab-switcher, .modal-container, .workspace-drawer-backdrop, .workspace-drawer.is-open, .workspace-drawer.mod-open"
      );
      const drawerOpen =
        overlayOpen ||
        (this.app.workspace.leftSplit &&
          this.app.workspace.leftSplit.collapsed === false) ||
        (this.app.workspace.rightSplit &&
          this.app.workspace.rightSplit.collapsed === false);
      this.button.style.display = view && !drawerOpen ? "flex" : "none";
    };

    this.registerEvent(
      this.app.workspace.on("active-leaf-change", this.updateVisibility)
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", this.updateVisibility)
    );
    this.registerEvent(
      this.app.workspace.on("file-open", this.updateVisibility)
    );

    this.observer = new MutationObserver(this.updateVisibility);
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });

    this.app.workspace.onLayoutReady(this.updateVisibility);
    this.updateVisibility();
  }

  onunload() {
    if (this.observer) this.observer.disconnect();
    if (this.button) this.button.remove();
  }

  scrollToBottom() {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view) {
      new Notice("ノートを開いてから押してください");
      return;
    }

    const mode = typeof view.getMode === "function" ? view.getMode() : "source";

    if (mode === "preview") {
      const scroller = view.containerEl.querySelector(
        ".markdown-reading-view, .markdown-preview-view"
      );
      if (scroller) {
        scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
        return;
      }
    }

    const editor = view.editor;
    if (!editor) return;

    const lastLine = editor.lastLine();
    const lastLineText = editor.getLine(lastLine);
    editor.scrollIntoView(
      {
        from: { line: lastLine, ch: 0 },
        to: { line: lastLine, ch: lastLineText.length },
      },
      true
    );

    const cmScroller = view.containerEl.querySelector(".cm-scroller");
    if (cmScroller) {
      requestAnimationFrame(() => {
        cmScroller.scrollTo({
          top: cmScroller.scrollHeight,
          behavior: "smooth",
        });
      });
    }
  }
};
