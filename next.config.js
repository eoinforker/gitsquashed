const fs = require('fs');

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    // set when the licensed font files are present, so the site only asks for them then
    NEXT_PUBLIC_LICENSED_FONTS: fs.existsSync('public/fonts/licensed/Diatype-Regular.otf') || fs.existsSync('public/fonts/licensed/Diatype-Regular.woff2') ? '1' : '0',
  },
  reactStrictMode: true,
  devIndicators: false,
};

module.exports = nextConfig;

import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
