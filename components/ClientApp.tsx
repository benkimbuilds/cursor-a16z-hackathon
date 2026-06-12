"use client";

import dynamic from "next/dynamic";
import LoadingScreen from "@/components/LoadingScreen";

const ChatApp = dynamic(() => import("@/components/ChatApp"), {
  ssr: false,
  loading: () => <LoadingScreen />,
});

export default function ClientApp() {
  return <ChatApp />;
}
