import { Suspense } from "react";
import { HomeRedirect } from "@/components/auth/HomeRedirect";

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeRedirect />
    </Suspense>
  );
}
