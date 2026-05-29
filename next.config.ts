/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',     // ← これがiPhone用に出力する設定です
  images: {
    unoptimized: true,   // ← 画像エラーを防ぎます
  },
};

export default nextConfig;