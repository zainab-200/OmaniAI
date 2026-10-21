{{--
    OmaniAI error page. Self-contained (no Vite/JS) so it still renders when the app is broken.
    Bilingual on purpose: unmatched routes (404) run before the language middleware, so the
    user's chosen language is not known here.
--}}
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>@yield('code') · {{ config('app.name', 'OmaniAI') }}</title>
    <style>
        :root { --bg: #ffffff; --fg: #0a0a0a; --muted: #64748b; --brand: #0f6b63; --card: #f8fafc; --border: #e2e8f0; }
        @media (prefers-color-scheme: dark) {
            :root { --bg: #090f11; --fg: #fafafa; --muted: #94a3b8; --brand: #36c9b6; --card: #0d1416; --border: #1e293b; }
        }
        * { box-sizing: border-box; }
        body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px;
               background: var(--bg); color: var(--fg); font-family: 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, system-ui, sans-serif; }
        main { width: 100%; max-width: 520px; text-align: center; }
        .logo { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; font-size: 18px; color: var(--fg); text-decoration: none; }
        .logo svg { width: 32px; height: 32px; color: var(--brand); fill: currentColor; }
        .code { margin: 28px 0 8px; font-size: 64px; font-weight: 700; color: var(--brand); line-height: 1; }
        .card { margin-top: 20px; padding: 20px; border: 1px solid var(--border); border-radius: 16px; background: var(--card); }
        h1 { margin: 0 0 6px; font-size: 20px; }
        p { margin: 0; color: var(--muted); line-height: 1.7; }
        .en { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border); }
        .en h1 { font-size: 17px; }
        .btn { display: inline-block; margin-top: 24px; padding: 10px 20px; border-radius: 10px; background: var(--brand); color: #fff; text-decoration: none; font-weight: 600; }
        .btn-en { display: block; font-size: 12px; font-weight: 500; opacity: .85; }
        @media (prefers-color-scheme: dark) { .btn { color: #071012; } }
    </style>
</head>
<body>
    <main>
        <a class="logo" href="{{ url('/') }}" dir="ltr">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M25.53 11.5A11 11 0 1 1 17.91 6.17" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="16" cy="17" r="3.4"/><path d="M25.5 1.8 26.9 5.6 30.7 7 26.9 8.4 25.5 12.2 24.1 8.4 20.3 7 24.1 5.6Z"/></svg>
            OmaniAI
        </a>

        <div class="code" dir="ltr">@yield('code')</div>

        <div class="card">
            <h1>@yield('title_ar')</h1>
            <p>@yield('message_ar')</p>

            <div class="en" dir="ltr" lang="en">
                <h1>@yield('title_en')</h1>
                <p>@yield('message_en')</p>
            </div>
        </div>

        <a class="btn" href="{{ url('/') }}">العودة إلى الصفحة الرئيسية<span class="btn-en" dir="ltr" lang="en">Back to home</span></a>
    </main>
</body>
</html>
