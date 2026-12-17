import { redirect } from "next/navigation";

/** 화면을 합쳐 옮겼어요. 옛 주소로 들어오면 새 위치로 보낸다. */
export default function Moved() {
  redirect("/school/settings#meeting-settings");
}
