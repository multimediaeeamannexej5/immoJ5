/** @type {import('next').NextConfig} */
const nextConfig = {
  // Les reçus (jusqu'à 5 Mo) passent par des Server Actions, limitées à 1 Mo par défaut
  experimental: {
    serverActions: { bodySizeLimit: '6mb' },
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
  },
  webpack(config) {
    // Nécessaire pour que heic2any (libheif-js WASM) fonctionne dans le bundle client
    config.experiments = { ...config.experiments, asyncWebAssembly: true }
    return config
  },
}

export default nextConfig
