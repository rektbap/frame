// Upload a roll — pick from Photos or Files, add optional metadata, upload to
// Storage, create the videos row. All logic is in useUpload; the screen just
// wires it to <UploadView> and sends the user back to their rolls when done.
import { useRouter } from "expo-router";

import { UploadView } from "@/upload/UploadView";
import { useUpload } from "@/upload/useUpload";

export default function UploadScreen() {
  const router = useRouter();
  const upload = useUpload();
  // replace() so Back doesn't return to a completed upload form.
  return <UploadView upload={upload} onDone={() => router.replace("/")} />;
}
