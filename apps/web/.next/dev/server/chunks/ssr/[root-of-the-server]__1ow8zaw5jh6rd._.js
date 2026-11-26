module.exports = [
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Page
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$api$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/api/navigation.react-server.js [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/components/navigation.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2d$controls$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/components/workspace/dashboard-controls.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/components/workspace/dashboard.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$features$2f$non$2d$emergency$2f$booking$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/features/non-emergency/booking.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$verification$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/lib/verification/api.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$catalog$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/apps/web/src/lib/catalog/api.ts [app-rsc] (ecmascript) <locals>");
;
;
;
;
;
;
;
const planned = "/lawyer/requests";
const urgent = "/lawyer/urgent";
const servicesHref = "/lawyer/services";
const verification = "/lawyer/verification";
function pageCount(result) {
    return result ? `${result.items.length}${result.nextOffset === null ? "" : "+"}` : "—";
}
function activity(items, base, title) {
    return items?.slice(0, 5).map(({ id, state })=>({
            href: `${base}/${id}`,
            title: `${title} · ${id.slice(0, 8)}`,
            state: state.toLowerCase().replaceAll("_", " ")
        })) ?? null;
}
async function Page() {
    const [result, services] = await Promise.all([
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$verification$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getVerification"])("/lawyer/verification-status"),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$catalog$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getCatalog"])("/lawyer/services", true)
    ]);
    const demo = Boolean(services.data?.demoPracticeAreas);
    if (!demo && "data" in result && result.data?.state !== "APPROVED") (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["redirect"])(verification);
    const [plannedRequests, urgentRequests] = await Promise.all([
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$catalog$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getCatalog"])(`${__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$features$2f$non$2d$emergency$2f$booking$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["prefix"]}/requests?view=lawyer&offset=0`, true),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$catalog$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getCatalog"])("/emergency/requests?view=lawyer&offset=0", true)
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceDashboard"], {
        role: "lawyer",
        title: "Welcome to your practice.",
        description: "Manage your legal services, client requests, and availability from one workspace.",
        children: [
            demo ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardNotice"], {
                children: "Demo account · Professional verification is unverified."
            }, void 0, false, {
                fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                lineNumber: 39,
                columnNumber: 15
            }, this) : "error" in result && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardNotice"], {
                error: true,
                children: "Verification status could not be loaded. Refresh to try again."
            }, void 0, false, {
                fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                lineNumber: 40,
                columnNumber: 32
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ServiceCards"], {
                items: [
                    {
                        tag: "Planned consultations",
                        title: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                "Manage your",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                                    lineNumber: 42,
                                    columnNumber: 61
                                }, this),
                                "legal practice."
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                            lineNumber: 42,
                            columnNumber: 48
                        }, this),
                        description: "Publish your services and manage your consultation availability.",
                        href: servicesHref,
                        label: "Manage services",
                        icon: "briefcase",
                        artwork: "planned"
                    },
                    {
                        tag: "Urgent assistance",
                        title: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                "Be available when",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                                    lineNumber: 43,
                                    columnNumber: 63
                                }, this),
                                "it matters."
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                            lineNumber: 43,
                            columnNumber: 44
                        }, this),
                        description: "Manage your emergency availability and review assigned urgent requests.",
                        href: urgent,
                        label: "Open urgent workspace",
                        icon: "siren",
                        artwork: "urgent"
                    }
                ]
            }, void 0, false, {
                fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                lineNumber: 41,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardMetrics"], {
                items: [
                    {
                        label: "Services",
                        icon: "briefcase",
                        value: pageCount(services.data),
                        href: servicesHref,
                        action: "View services"
                    },
                    {
                        label: "Planned requests",
                        icon: "clipboard",
                        value: pageCount(plannedRequests.data),
                        href: planned,
                        action: "View requests"
                    },
                    {
                        label: "Urgent requests",
                        icon: "siren",
                        value: pageCount(urgentRequests.data),
                        href: urgent,
                        action: "View requests"
                    },
                    {
                        label: "Verification",
                        icon: "shield",
                        value: demo ? "Demo" : "error" in result ? "—" : "Approved",
                        href: verification,
                        action: "View status"
                    }
                ]
            }, void 0, false, {
                fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                lineNumber: 45,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["DashboardLower"], {
                actions: [
                    {
                        href: "/lawyer/calendar",
                        label: "Manage availability",
                        description: "Set your consultation schedule",
                        icon: "calendar"
                    },
                    {
                        href: "/lawyer/cases",
                        label: "My cases",
                        description: "Open your private case workspace",
                        icon: "folder"
                    },
                    {
                        href: "/lawyer/earnings",
                        label: "Review earnings",
                        description: "View your professional payments",
                        icon: "wallet"
                    },
                    {
                        href: verification,
                        label: "Professional verification",
                        description: "Review your application status",
                        icon: "shield"
                    }
                ],
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2d$controls$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["ActivityPanel"], {
                    title: "Your practice activity",
                    tabs: [
                        {
                            label: "Planned requests",
                            icon: "clipboard",
                            href: planned,
                            linkLabel: "View requests",
                            emptyTitle: "No planned requests yet",
                            emptyText: "New consultation requests from clients will appear here.",
                            action: {
                                href: servicesHref,
                                label: "Manage services"
                            },
                            entries: activity(plannedRequests.data?.items, planned, "Planned request")
                        },
                        {
                            label: "Urgent requests",
                            icon: "siren",
                            href: urgent,
                            linkLabel: "View urgent requests",
                            emptyTitle: "No assigned urgent requests",
                            emptyText: "Manage your emergency availability to receive eligible requests.",
                            action: {
                                href: urgent,
                                label: "Manage urgent availability"
                            },
                            entries: activity(urgentRequests.data?.items, urgent, "Urgent request")
                        }
                    ]
                }, void 0, false, {
                    fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                    lineNumber: 57,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
                lineNumber: 51,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx",
        lineNumber: 38,
        columnNumber: 5
    }, this);
}
}),
"[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx [app-rsc] (ecmascript, Next.js Server Component)", (function(__turbopack_context__){

__turbopack_context__.n(__turbopack_context__.i("[project]/apps/web/src/app/(workspace)/lawyer/dashboard/page.tsx [app-rsc] (ecmascript)"));
}),
"[project]/apps/web/src/components/workspace/dashboard-controls.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ActivityPanel",
    ()=>ActivityPanel,
    "MobileMenu",
    ()=>MobileMenu,
    "QuickJump",
    ()=>QuickJump
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const ActivityPanel = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call ActivityPanel() from the server but ActivityPanel is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/apps/web/src/components/workspace/dashboard-controls.tsx", "ActivityPanel");
const MobileMenu = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call MobileMenu() from the server but MobileMenu is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/apps/web/src/components/workspace/dashboard-controls.tsx", "MobileMenu");
const QuickJump = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call QuickJump() from the server but QuickJump is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/apps/web/src/components/workspace/dashboard-controls.tsx", "QuickJump");
}),
"[project]/apps/web/src/components/workspace/dashboard-controls.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2d$controls$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/apps/web/src/components/workspace/dashboard-controls.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2d$controls$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
}),
"[project]/apps/web/src/components/workspace/dashboard.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "DashboardLower",
    ()=>DashboardLower,
    "DashboardMetrics",
    ()=>DashboardMetrics,
    "DashboardNotice",
    ()=>DashboardNotice,
    "ServiceCards",
    ()=>ServiceCards,
    "WorkspaceDashboard",
    ()=>WorkspaceDashboard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/image-component.js [app-rsc] (ecmascript) <export Image as default>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$actions$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/lib/auth/actions.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2d$controls$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/components/workspace/dashboard-controls.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/components/workspace/icons.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/apps/web/src/components/workspace/workspace.module.css [app-rsc] (css module)");
;
;
;
;
;
;
;
const clientNav = [
    {
        label: "Workspace",
        links: [
            {
                href: "/client/dashboard",
                label: "Overview",
                icon: "dashboard"
            },
            {
                href: "/client/profile",
                label: "Profile",
                icon: "user"
            }
        ]
    },
    {
        label: "Legal services",
        links: [
            {
                href: "/client/non-emergency/start",
                label: "Non-emergency",
                icon: "briefcase"
            },
            {
                href: "/client/emergency/start",
                label: "Emergency",
                icon: "siren"
            },
            {
                href: "/client/bookings",
                label: "Bookings",
                icon: "calendar"
            },
            {
                href: "/client/cases",
                label: "My cases",
                icon: "folder"
            },
            {
                href: "/client/payments",
                label: "Payments",
                icon: "wallet"
            }
        ]
    },
    {
        label: "Preferences",
        links: [
            {
                href: "/client/notifications",
                label: "Notifications",
                icon: "bell"
            },
            {
                href: "/client/support",
                label: "Support",
                icon: "support"
            },
            {
                href: "/client/settings",
                label: "Settings",
                icon: "settings"
            }
        ]
    }
];
const lawyerNav = [
    {
        label: "Workspace",
        links: [
            {
                href: "/lawyer/dashboard",
                label: "Overview",
                icon: "dashboard"
            },
            {
                href: "/lawyer/onboarding",
                label: "Onboarding",
                icon: "user"
            },
            {
                href: "/lawyer/verification",
                label: "Verification",
                icon: "shield"
            }
        ]
    },
    {
        label: "Legal practice",
        links: [
            {
                href: "/lawyer/services",
                label: "Services",
                icon: "briefcase"
            },
            {
                href: "/lawyer/calendar",
                label: "Availability",
                icon: "calendar"
            },
            {
                href: "/lawyer/requests",
                label: "Planned requests",
                icon: "clipboard"
            },
            {
                href: "/lawyer/urgent",
                label: "Emergency requests",
                icon: "siren"
            },
            {
                href: "/lawyer/cases",
                label: "My cases",
                icon: "folder"
            },
            {
                href: "/lawyer/earnings",
                label: "Earnings",
                icon: "wallet"
            }
        ]
    },
    {
        label: "Preferences",
        links: [
            {
                href: "/lawyer/notifications",
                label: "Notifications",
                icon: "bell"
            },
            {
                href: "/lawyer/settings",
                label: "Settings",
                icon: "settings"
            }
        ]
    }
];
function WorkspaceSidebar({ role }) {
    const groups = role === "client" ? clientNav : lawyerNav;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].sidebar,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].brand,
                href: "/",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].logo,
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                            name: "scale"
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                            lineNumber: 56,
                            columnNumber: 39
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 56,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        children: [
                            "WakeelNow",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].dot,
                                children: "."
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 57,
                                columnNumber: 24
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 57,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 55,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].workspace,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].avatar,
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                            name: "user"
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                            lineNumber: 60,
                            columnNumber: 41
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 60,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                children: [
                                    role === "client" ? "Client" : "Lawyer",
                                    " workspace"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 61,
                                columnNumber: 14
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].small,
                                children: [
                                    role === "client" ? "Personal" : "Professional",
                                    " account"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 62,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 61,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 59,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                "aria-label": "Workspace navigation",
                children: groups.map((group)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].navLabel,
                                children: group.label
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 68,
                                columnNumber: 13
                            }, this),
                            group.links.map(({ href, label, icon })=>{
                                const active = href === `/${role}/dashboard`;
                                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                    href: href,
                                    className: active ? __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].active : undefined,
                                    "aria-current": active ? "page" : undefined,
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                            name: icon
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                            lineNumber: 72,
                                            columnNumber: 17
                                        }, this),
                                        label
                                    ]
                                }, href, true, {
                                    fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                    lineNumber: 71,
                                    columnNumber: 22
                                }, this);
                            })
                        ]
                    }, group.label, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 67,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 65,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].bottom,
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                    action: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$actions$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["signOut"],
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "submit",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                name: "logout"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 78,
                                columnNumber: 83
                            }, this),
                            "Sign out"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 78,
                        columnNumber: 61
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                    lineNumber: 78,
                    columnNumber: 38
                }, this)
            }, void 0, false, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 78,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
        lineNumber: 54,
        columnNumber: 5
    }, this);
}
function WorkspaceDashboard({ role, title, description, children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].dashboard,
        "data-workspace-dashboard": true,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(WorkspaceSidebar, {
                role: role
            }, void 0, false, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 88,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].workspaceMain,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].header,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].breadcrumb,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2d$controls$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["MobileMenu"], {
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(WorkspaceSidebar, {
                                            role: role
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                            lineNumber: 92,
                                            columnNumber: 25
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 92,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].muted,
                                        children: "Workspace"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 93,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                        name: "chevron"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 93,
                                        columnNumber: 60
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                        children: "Overview"
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 93,
                                        columnNumber: 92
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 91,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].headerActions,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$dashboard$2d$controls$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["QuickJump"], {}, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 96,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].iconButton,
                                        href: `/${role}/notifications`,
                                        "aria-label": "Notifications",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                            name: "bell"
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                            lineNumber: 97,
                                            columnNumber: 108
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 97,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].avatar,
                                        href: role === "client" ? "/client/profile" : "/lawyer/settings",
                                        "aria-label": role === "client" ? "Profile" : "Settings",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                            name: "user"
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                            lineNumber: 98,
                                            columnNumber: 167
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 98,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 95,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 90,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].content,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].welcome,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].eyebrow,
                                                children: role === "client" ? "Your legal workspace" : "Your professional workspace"
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                                lineNumber: 104,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                                children: title
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                                lineNumber: 105,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                children: description
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                                lineNumber: 106,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 103,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].secure,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                                name: "shield"
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                                lineNumber: 108,
                                                columnNumber: 44
                                            }, this),
                                            "Private workspace"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 108,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 102,
                                columnNumber: 11
                            }, this),
                            children,
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].foot,
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: "WakeelNow · Legal access, reimagined."
                                }, void 0, false, {
                                    fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                    lineNumber: 111,
                                    columnNumber: 43
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 111,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 101,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 89,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
        lineNumber: 87,
        columnNumber: 5
    }, this);
}
function ServiceCards({ items }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].services,
        children: items.map((item)=>{
            const urgent = item.artwork === "urgent";
            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
                className: `${__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].service} ${urgent ? __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].urgent : __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].planned}`,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].tag,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                name: item.icon
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 123,
                                columnNumber: 37
                            }, this),
                            item.tag
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 123,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: item.title
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 124,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: item.description
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 125,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].btn}${urgent ? ` ${__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].gold}` : ""}`,
                        href: item.href,
                        children: [
                            item.label,
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                name: "external"
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 126,
                                columnNumber: 106
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 126,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__["default"], {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].art,
                        src: `/workspace/${item.artwork}.svg`,
                        alt: "",
                        width: 190,
                        height: 220,
                        loading: "eager"
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 127,
                        columnNumber: 9
                    }, this)
                ]
            }, item.href, true, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 122,
                columnNumber: 7
            }, this);
        })
    }, void 0, false, {
        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
        lineNumber: 119,
        columnNumber: 10
    }, this);
}
function DashboardMetrics({ items }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        "aria-labelledby": "workspace-metrics",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].sectionHead,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        id: "workspace-metrics",
                        children: "At a glance"
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 137,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].muted,
                        children: "Your account overview"
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 137,
                        columnNumber: 52
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 136,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].metrics,
                children: items.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].metric,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].metricTop,
                                children: [
                                    item.label,
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].ico,
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                            name: item.icon
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                            lineNumber: 141,
                                            columnNumber: 86
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 141,
                                        columnNumber: 57
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 141,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                children: item.value
                            }, void 0, false, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 142,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].muted,
                                href: item.href,
                                children: [
                                    item.action,
                                    " →"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 142,
                                columnNumber: 40
                            }, this)
                        ]
                    }, item.label, true, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 140,
                        columnNumber: 28
                    }, this))
            }, void 0, false, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 139,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
        lineNumber: 135,
        columnNumber: 5
    }, this);
}
function DashboardLower({ children, actions }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].lower,
        children: [
            children,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].panel,
                "aria-labelledby": "workspace-actions",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].panelHead,
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                            id: "workspace-actions",
                            children: "Quick actions"
                        }, void 0, false, {
                            fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                            lineNumber: 154,
                            columnNumber: 43
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 154,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].quick,
                        children: actions.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                href: item.href,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].quickIcon,
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                            name: item.icon
                                        }, void 0, false, {
                                            fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                            lineNumber: 157,
                                            columnNumber: 48
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 157,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                                children: item.label
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                                lineNumber: 158,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                children: item.description
                                            }, void 0, false, {
                                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                                lineNumber: 158,
                                                columnNumber: 48
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 158,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$icons$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["WorkspaceIcon"], {
                                        name: "chevron",
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].arrow
                                    }, void 0, false, {
                                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                        lineNumber: 159,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, item.href, true, {
                                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                                lineNumber: 156,
                                columnNumber: 32
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                        lineNumber: 155,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
                lineNumber: 153,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
        lineNumber: 151,
        columnNumber: 5
    }, this);
}
function DashboardNotice({ children, error = false }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$components$2f$workspace$2f$workspace$2e$module$2e$css__$5b$app$2d$rsc$5d$__$28$css__module$29$__["default"].notice,
        role: error ? "alert" : "status",
        children: children
    }, void 0, false, {
        fileName: "[project]/apps/web/src/components/workspace/dashboard.tsx",
        lineNumber: 168,
        columnNumber: 10
    }, this);
}
}),
"[project]/apps/web/src/components/workspace/icons.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "WorkspaceIcon",
    ()=>WorkspaceIcon
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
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
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
        "aria-hidden": "true",
        className: className,
        width: "19",
        height: "19",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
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
}),
"[project]/apps/web/src/components/workspace/workspace.module.css [app-rsc] (css module)", ((__turbopack_context__) => {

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
"[project]/apps/web/src/features/non-emergency/booking.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getBooking",
    ()=>getBooking,
    "pakistanDay",
    ()=>pakistanDay,
    "prefix",
    ()=>prefix,
    "slotQuery",
    ()=>slotQuery
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$catalog$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/apps/web/src/lib/catalog/api.ts [app-rsc] (ecmascript) <locals>");
;
const prefix = "/non-emergency";
function pakistanDay() {
    return new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Karachi",
        dateStyle: "short"
    }).format(new Date());
}
function slotQuery(from, days, serviceId, requestId, mode) {
    const start = Date.parse(`${from}T00:00:00+05:00`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !Number.isFinite(start)) return null;
    const query = new URLSearchParams({
        serviceId,
        startsFrom: new Date(start).toISOString(),
        startsBefore: new Date(start + days * 86400000).toISOString()
    });
    if (requestId) query.set("requestId", requestId);
    if (mode) query.set("mode", mode);
    return query;
}
function getBooking(id) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$catalog$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getCatalog"])(`${prefix}/requests/${id}`, true);
}
}),
"[project]/apps/web/src/lib/catalog/api.ts [app-rsc] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "catalogRequest",
    ()=>catalogRequest,
    "getCatalog",
    ()=>getCatalog,
    "modes",
    ()=>modes,
    "uuid",
    ()=>uuid
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/lib/auth/server.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$config$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/web/src/lib/config.ts [app-rsc] (ecmascript)");
;
;
const modes = [
    {
        value: "PHONE",
        label: "Phone"
    },
    {
        value: "VIDEO",
        label: "Video"
    },
    {
        value: "ON_SITE",
        label: "On site"
    }
];
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
async function catalogRequest(path, { authenticated = false, method = "GET", body, idempotencyKey } = {}) {
    const token = authenticated ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$auth$2f$server$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["accessToken"])() : null;
    if (authenticated && !token) return new Response(null, {
        status: 401
    });
    const origin = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$web$2f$src$2f$lib$2f$config$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["parseApiOrigin"])(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
    try {
        return await fetch(`${origin}/api/v1${path}`, {
            method,
            cache: "no-store",
            signal: AbortSignal.timeout(6500),
            headers: {
                Accept: "application/json",
                ...token ? {
                    Authorization: `Bearer ${token}`
                } : {},
                ...idempotencyKey ? {
                    "Idempotency-Key": idempotencyKey
                } : {},
                ...body ? {
                    "Content-Type": "application/json"
                } : {}
            },
            body: body ? JSON.stringify(body) : undefined
        });
    } catch  {
        return null;
    }
}
async function getCatalog(path, authenticated = false) {
    const response = await catalogRequest(path, {
        authenticated
    });
    return response?.ok ? {
        data: await response.json(),
        status: response.status
    } : {
        data: null,
        status: response?.status ?? 503
    };
}
;
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__1ow8zaw5jh6rd._.js.map