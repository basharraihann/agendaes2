<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#ffffff">
    {{-- Pratinjau tautan (WhatsApp, Telegram, Facebook, dll.) --}}
    <meta name="description" content="Pemantauan agenda Kepala Biro dan Inspektur Kemenko Pangan dalam satu layar.">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Agenda Eselon 2 · Kemenko Pangan">
    <meta property="og:title" content="Agenda Eselon 2 · Sekretariat Kemenko Pangan">
    <meta property="og:description" content="Pemantauan agenda Kepala Biro dan Inspektur dalam satu layar: posisi, jadwal, dan tempat kegiatan.">
    <meta property="og:url" content="{{ url('/') }}">
    <meta property="og:image" content="{{ asset('images/og-preview.jpg') }}?v=1">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Tampilan halaman masuk Agenda Eselon 2">
    <meta property="og:locale" content="id_ID">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="/favicon.ico?v=2" sizes="48x48">
    <link rel="icon" type="image/png" href="/icons/favicon-32.png?v=2" sizes="32x32">
    <link rel="icon" type="image/png" href="/icons/favicon-96.png?v=2" sizes="96x96">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png?v=3">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="Agenda Eselon 2">
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=figtree:400,500,600,700&display=swap" rel="stylesheet">
    <title inertia>{{ config('app.name') }}</title>
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    @inertiaHead
    <link rel="stylesheet" href="{{ asset('css/gerak.css') }}?v={{ filemtime(public_path('css/gerak.css')) }}">
</head>
<body class="antialiased">
    @inertia
    <script src="{{ asset('js/gerak.js') }}?v={{ filemtime(public_path('js/gerak.js')) }}"></script>
</body>
</html>
