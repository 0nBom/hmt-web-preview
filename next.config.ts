import type { NextConfig } from "next";

/**
 * 브라우저는 항상 같은 출처의 `/api/...`만 부르고, 이 프록시가 개발 서버로 넘긴다
 * (로그인 쿠키·패스키·CSRF가 localhost:3000 출처로 묶이게 하려는 것). 바꾸려면 HMT_API_ORIGIN을 쓴다.
 */
const API_ORIGIN = (process.env.HMT_API_ORIGIN ?? "https://dev.hmt.kro.kr").replace(/\/$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API_ORIGIN}/api/:path*` },
      // 개발 서버의 교내 명렬 시연 API(운영에는 없다)
      { source: "/local/api/:path*", destination: `${API_ORIGIN}/local/api/:path*` },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
