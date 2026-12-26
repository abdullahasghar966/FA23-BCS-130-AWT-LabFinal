import Link from "next/link";
import { Message } from "@/components/Message";

export default function ResourceNotFound() {
  return (
    <Message
      title="Equipment not found (404)"
      text="There is no lab equipment with this ID. It may have been removed, or the link may be wrong."
    >
      <Link href="/resources" className="btn-primary">
        Browse equipment
      </Link>
    </Message>
  );
}
