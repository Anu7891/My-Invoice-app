// Runtime environment flags.

const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();

/**
 * Demo mode — open the app with `?demo` to explore it with fictional sample data.
 * Demo data lives in its own browser storage and never touches the cloud database.
 */
export const IS_DEMO = params.has('demo');
