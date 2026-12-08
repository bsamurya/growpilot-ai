$ErrorActionPreference = 'Stop'
if (!(Test-Path frontend/.env.local)) { Copy-Item frontend/.env.local.example frontend/.env.local }
Write-Host 'Created frontend/.env.local. Edit it with your Supabase project URL and anon/publishable key.'
Write-Host 'Then run: cd frontend; npm install; npm run dev'
