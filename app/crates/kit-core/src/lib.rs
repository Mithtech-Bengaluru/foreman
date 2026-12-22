//! Foreman's hook rules. A port of kit/hooks and kit/lib: the Node files are the reference.
//! When this crate cannot mirror them it says so (`js::unsure`) and the caller runs the Node hook.
pub mod env;
pub mod guard;
pub mod js;
pub mod os;
pub mod route;
pub mod session;

/// The Node sources this build was ported from. A kit whose files differ is newer (or older) than the binary.
const PORTED: &[(&str, &str)] = &[
    ("hooks/guard.mjs", include_str!("../../../../kit/hooks/guard.mjs")),
    ("hooks/route-guard.mjs", include_str!("../../../../kit/hooks/route-guard.mjs")),
    ("hooks/session-start.mjs", include_str!("../../../../kit/hooks/session-start.mjs")),
    ("lib/guard.mjs", include_str!("../../../../kit/lib/guard.mjs")),
    ("lib/site.mjs", include_str!("../../../../kit/lib/site.mjs")),
    ("lib/common.mjs", include_str!("../../../../kit/lib/common.mjs")),
    ("lib/route.mjs", include_str!("../../../../kit/lib/route.mjs")),
    ("lib/agents.mjs", include_str!("../../../../kit/lib/agents.mjs")),
    ("lib/os.mjs", include_str!("../../../../kit/lib/os.mjs")),
];

/// The ported files of `kit` that differ from this build. Line endings do not count.
pub fn stale(kit: &std::path::Path) -> Vec<&'static str> {
    let same = |a: &str, b: &str| a.bytes().filter(|c| *c != b'\r').eq(b.bytes().filter(|c| *c != b'\r'));
    PORTED
        .iter()
        .filter(|(f, src)| std::fs::read_to_string(kit.join(f)).is_ok_and(|now| !same(&now, src)))
        .map(|(f, _)| *f)
        .collect()
}
