/**
 * ComfyUI-NodeTypeLabel
 * Shows the original node type (type / class_type) for renamed nodes.
 * Front-end only: no backend nodes, no workflow data changes.
 */
import { app } from "../../scripts/app.js";

const EXT_NAME = "NodeTypeLabel";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Resolve the raw node type; subgraph nodes use a UUID as type, fall back to comfyClass or "Subgraph". */
function getRawType(node) {
  const type = node?.type;
  if (!type) return node?.comfyClass || "";
  if (UUID_RE.test(type)) return node?.comfyClass || "Subgraph";
  return type;
}

/** Only show the label when a custom title differs from the raw type, to avoid cluttering the canvas. */
function shouldShow(node, type) {
  if (!node || !type) return false;
  if (node.flags?.collapsed) return false;
  const title = node.title;
  return typeof title === "string" && title.length > 0 && title !== type;
}

function drawTypeLabel(node, orig, args) {
  const result = orig?.apply?.(node, args);
  try {
    const type = getRawType(node);
    if (!shouldShow(node, type)) return result;

    const ctx = args[0];
    const H = globalThis.LiteGraph?.NODE_TITLE_HEIGHT ?? 30;
    const font = "11px Consolas, 'Courier New', monospace";
    const pad = 5;
    const height = 16;

    ctx.save();
    ctx.font = font;
    const width = ctx.measureText(type).width + pad * 2;
    const x = 0;
    // Apt_Preset's executionTime badge occupies -H-20 .. -H; move our label up 20px when present.
    const hasExecBadge =
      node.ty_et_execution_time !== undefined || node.ty_et_start_time !== undefined;
    const y = -H - height - 3 - (hasExecBadge ? 20 : 0);

    ctx.fillStyle = "rgba(16, 16, 16, 0.78)";
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, width, height, 4);
    } else {
      ctx.rect(x, y, width, height);
    }
    ctx.fill();

    ctx.fillStyle = "#d9d9d9";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(type, x + pad, y + height / 2 + 0.5);
    ctx.restore();
  } catch (e) {
    console.warn(`[${EXT_NAME}] draw failed:`, e);
  }
  return result;
}

function copyText(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
}

/**
 * Wrap getExtraMenuOptions on the node instance so it runs after all prototype-level
 * menu plugins (e.g. Apt_Preset's "在线PS") and can reliably unshift our item to the top.
 */
function wrapNodeMenu(node) {
  if (!node || node.__ntlMenuWrapped) return;
  node.__ntlMenuWrapped = true;
  const origMenu = node.getExtraMenuOptions;
  node.getExtraMenuOptions = function () {
    const result = origMenu?.apply(this, arguments);
    const options = Array.isArray(arguments[1])
      ? arguments[1]
      : Array.isArray(arguments[0])
        ? arguments[0]
        : null;
    const type = getRawType(this);
    if (type) {
      const item = {
        content: `节点类型: ${type}`,
        callback: () => copyText(type),
      };
      // Always mutate the options array passed by the caller: instance wrappers such as
      // cg-use-everywhere ignore the return value and keep working on `options`.
      const target = options ?? (Array.isArray(result) ? result : null);
      if (target) {
        target.unshift(item, null);
      }
    }
    return result;
  };
}

app.registerExtension({
  name: EXT_NAME,

  async beforeRegisterNodeDef(nodeType) {
    // Draw the raw type label above the title bar (Canvas mode; Vue nodes use the context menu).
    const origDraw = nodeType.prototype.onDrawForeground;
    nodeType.prototype.onDrawForeground = function (ctx) {
      return drawTypeLabel(this, origDraw, arguments);
    };
  },

  // Context menu: wrap per node instance (late) so the type item stays above
  // prototype-level unshifts such as Apt_Preset's "在线PS".
  async nodeCreated(node) {
    wrapNodeMenu(node);
  },

  async loadedGraphNode(node) {
    wrapNodeMenu(node);
  },
});
