(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/apps/web/src/components/workspace/dashboard-controls.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ActivityPanel",
    ()=>ActivityPanel,
    "MobileMenu",
    ()=>MobileMenu,
    "QuickJump",
    ()=>QuickJump
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/components/workspace/icons.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/apps/web/src/components/workspace/workspace.module.css [app-client] (css module)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
"use client";
;
;
;
;
function MobileMenu({ children }) {
    _s();
    const dialog = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                "data-no-loading": true,
                className: `${__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].iconButton} ${__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].menuButton}`,
                "aria-label": "Open menu",
                "aria-haspopup": "dialog",
                onClick: ()=>dialog.current?.showModal(),
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                    name: "menu"
                }, void 0, false, {
                    fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                    lineNumber: 13,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                lineNumber: 12,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("dialog", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].drawer,
                ref: dialog,
                "aria-label": "Workspace menu",
                onClick: (event)=>{
                    if (event.target === event.currentTarget || event.target instanceof Element && event.target.closest("a")) dialog.current?.close();
                },
                children: [
                    children,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        "data-no-loading": true,
                        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].iconButton} ${__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].closeMenu}`,
                        "aria-label": "Close menu",
                        onClick: ()=>dialog.current?.close(),
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                            name: "close"
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                            lineNumber: 21,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                        lineNumber: 20,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                lineNumber: 15,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
        lineNumber: 11,
        columnNumber: 5
    }, this);
}
_s(MobileMenu, "XgwKeSAsoUKlFtTyP6HNHe9gHWc=");
_c = MobileMenu;
function QuickJump() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
        type: "button",
        "data-no-loading": true,
        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].search,
        "aria-haspopup": "dialog",
        onClick: ()=>window.dispatchEvent(new CustomEvent("wakeel:open-palette")),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                name: "search"
            }, void 0, false, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                lineNumber: 31,
                columnNumber: 7
            }, this),
            " Quick jump ",
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("kbd", {
                children: "Ctrl K"
            }, void 0, false, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                lineNumber: 31,
                columnNumber: 50
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
        lineNumber: 30,
        columnNumber: 5
    }, this);
}
_c1 = QuickJump;
function ActivityPanel({ tabs, title }) {
    _s1();
    const [selected, setSelected] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const id = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"])();
    const tab = tabs[selected];
    function move(event, index) {
        const next = {
            ArrowLeft: (index + tabs.length - 1) % tabs.length,
            ArrowRight: (index + 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        setSelected(next);
        document.getElementById(`${id}-tab-${next}`)?.focus();
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].panel,
        "aria-labelledby": `${id}-title`,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].panelHead,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        id: `${id}-title`,
                        children: title
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                        lineNumber: 68,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: tab.href,
                        children: [
                            tab.linkLabel,
                            " ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                name: "external"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                                lineNumber: 69,
                                columnNumber: 47
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                        lineNumber: 69,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                lineNumber: 67,
                columnNumber: 7
            }, this),
            tabs.length > 1 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].tabs,
                role: "tablist",
                "aria-labelledby": `${id}-title`,
                children: tabs.map(({ label }, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        "data-no-loading": true,
                        role: "tab",
                        id: `${id}-tab-${index}`,
                        "aria-selected": index === selected,
                        "aria-controls": `${id}-content`,
                        tabIndex: index === selected ? 0 : -1,
                        onClick: ()=>setSelected(index),
                        onKeyDown: (event)=>move(event, index),
                        children: label
                    }, label, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                        lineNumber: 74,
                        columnNumber: 13
                    }, this))
            }, void 0, false, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                lineNumber: 72,
                columnNumber: 9
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                id: `${id}-content`,
                role: tabs.length > 1 ? "tabpanel" : undefined,
                "aria-labelledby": tabs.length > 1 ? `${id}-tab-${selected}` : undefined,
                children: tab.entries?.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].activityList,
                    children: tab.entries.map((entry)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                href: entry.href,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                        children: entry.title
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                                        lineNumber: 84,
                                        columnNumber: 84
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: entry.state
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                                        lineNumber: 84,
                                        columnNumber: 114
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                                lineNumber: 84,
                                columnNumber: 60
                            }, this)
                        }, entry.href, false, {
                            fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                            lineNumber: 84,
                            columnNumber: 39
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                    lineNumber: 83,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].empty,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].emptyIcon,
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                name: tab.icon
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                                lineNumber: 88,
                                columnNumber: 47
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                            lineNumber: 88,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                            children: tab.entries ? tab.emptyTitle : "Activity unavailable"
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                            lineNumber: 89,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            children: tab.entries ? tab.emptyText : "Open this section to check for updates."
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                            lineNumber: 90,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$client$5d$__$28$css__module$29$__["default"].btn,
                            href: tab.entries ? tab.action.href : tab.href,
                            children: [
                                tab.entries ? tab.action.label : tab.linkLabel,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                    name: "arrow"
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                                    lineNumber: 92,
                                    columnNumber: 63
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                            lineNumber: 91,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                    lineNumber: 87,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
                lineNumber: 80,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/src/components/workspace/dashboard-controls.tsx",
        lineNumber: 66,
        columnNumber: 5
    }, this);
}
_s1(ActivityPanel, "Fwe48DeEF4ctCWXUzS3N5AX9VGU=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"]
    ];
});
_c2 = ActivityPanel;
var _c, _c1, _c2;
__turbopack_context__.k.register(_c, "MobileMenu");
__turbopack_context__.k.register(_c1, "QuickJump");
__turbopack_context__.k.register(_c2, "ActivityPanel");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/web/src/components/workspace/icons.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "WorkspaceIcon",
    ()=>WorkspaceIcon
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
;
const paths = {
    scale: "M12 3v18M5 21h14M3 7h18M6 7l-4 8h8L6 7Zm12 0-4 8h8l-4-8Z",
    user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    dashboard: "M3 3h7v9H3zm11 0h7v5h-7zM3 16h7v5H3zm11-4h7v9h-7z",
    briefcase: "M3 7h18v13H3zM8 7V4h8v3M3 12h18m-11 0v2h4v-2",
    siren: "M3 19h18v3H3zm3 0v-7a6 6 0 1 1 12 0v7M12 2V0M4 6 2 4m18 2 2-2",
    calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-14 4h2m3 0h2m3 0h1m-11 3h2m3 0h2",
    folder: "M3 19V5h6l3 3h8v3M3 19l4-8h15l-4 8Z",
    wallet: "M20 8V5H5a2 2 0 0 0-2 2v12h17v-4M3 8h17a2 2 0 0 1 2 2v5h-7a3 3 0 0 1 0-6h7m-6 3h.01",
    bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0",
    support: "M3 14v-2a9 9 0 0 1 18 0v2M3 13h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z",
    settings: "M4 7h16M4 17h16M9 4v6m6 4v6",
    logout: "M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4",
    chevron: "m9 6 6 6-6 6",
    external: "M7 17 17 7M7 7h10v10",
    arrow: "M4 12h15m-6-6 6 6-6 6",
    search: "M16 16l5 5m-3-11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
    shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-10 2 2 4-4",
    clipboard: "M8 5H5v16h14V5h-3m-8-2h8v4H8zm0 8h8m-8 4h8m-8 3h5",
    menu: "M4 6h16M4 12h16M4 18h16",
    close: "m6 6 12 12M6 18 18 6"
};
function WorkspaceIcon({ name, className }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
        "aria-hidden": "true",
        className: className,
        width: "19",
        height: "19",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
            d: paths[name]
        }, void 0, false, {
            fileName: "[project]/apps/web/src/components/workspace/icons.tsx",
            lineNumber: 28,
            columnNumber: 5
        }, this)
    }, void 0, false, {
        fileName: "[project]/apps/web/src/components/workspace/icons.tsx",
        lineNumber: 27,
        columnNumber: 10
    }, this);
}
_c = WorkspaceIcon;
var _c;
__turbopack_context__.k.register(_c, "WorkspaceIcon");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/web/src/components/workspace/workspace.module.css [app-client] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "active": "workspace-module__l-8gNG__active",
  "activityList": "workspace-module__l-8gNG__activityList",
  "arrow": "workspace-module__l-8gNG__arrow",
  "art": "workspace-module__l-8gNG__art",
  "avatar": "workspace-module__l-8gNG__avatar",
  "bottom": "workspace-module__l-8gNG__bottom",
  "brand": "workspace-module__l-8gNG__brand",
  "breadcrumb": "workspace-module__l-8gNG__breadcrumb",
  "btn": "workspace-module__l-8gNG__btn",
  "closeMenu": "workspace-module__l-8gNG__closeMenu",
  "content": "workspace-module__l-8gNG__content",
  "dashboard": "workspace-module__l-8gNG__dashboard",
  "dot": "workspace-module__l-8gNG__dot",
  "drawer": "workspace-module__l-8gNG__drawer",
  "empty": "workspace-module__l-8gNG__empty",
  "emptyIcon": "workspace-module__l-8gNG__emptyIcon",
  "eyebrow": "workspace-module__l-8gNG__eyebrow",
  "foot": "workspace-module__l-8gNG__foot",
  "gold": "workspace-module__l-8gNG__gold",
  "header": "workspace-module__l-8gNG__header",
  "headerActions": "workspace-module__l-8gNG__headerActions",
  "ico": "workspace-module__l-8gNG__ico",
  "iconButton": "workspace-module__l-8gNG__iconButton",
  "logo": "workspace-module__l-8gNG__logo",
  "lower": "workspace-module__l-8gNG__lower",
  "menuButton": "workspace-module__l-8gNG__menuButton",
  "metric": "workspace-module__l-8gNG__metric",
  "metricTop": "workspace-module__l-8gNG__metricTop",
  "metrics": "workspace-module__l-8gNG__metrics",
  "muted": "workspace-module__l-8gNG__muted",
  "navLabel": "workspace-module__l-8gNG__navLabel",
  "notice": "workspace-module__l-8gNG__notice",
  "panel": "workspace-module__l-8gNG__panel",
  "panelHead": "workspace-module__l-8gNG__panelHead",
  "planned": "workspace-module__l-8gNG__planned",
  "quick": "workspace-module__l-8gNG__quick",
  "quickIcon": "workspace-module__l-8gNG__quickIcon",
  "search": "workspace-module__l-8gNG__search",
  "sectionHead": "workspace-module__l-8gNG__sectionHead",
  "secure": "workspace-module__l-8gNG__secure",
  "service": "workspace-module__l-8gNG__service",
  "services": "workspace-module__l-8gNG__services",
  "sidebar": "workspace-module__l-8gNG__sidebar",
  "small": "workspace-module__l-8gNG__small",
  "tabs": "workspace-module__l-8gNG__tabs",
  "tag": "workspace-module__l-8gNG__tag",
  "urgent": "workspace-module__l-8gNG__urgent",
  "welcome": "workspace-module__l-8gNG__welcome",
  "workspace": "workspace-module__l-8gNG__workspace",
  "workspaceMain": "workspace-module__l-8gNG__workspaceMain",
});
}),
]);

//# sourceMappingURL=apps_web_src_components_workspace_1zykot6zu_swn._.js.map