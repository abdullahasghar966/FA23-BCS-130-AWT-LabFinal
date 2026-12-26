import Link from "next/link";
import { Message } from "@/components/Message";

export default function NotFound() {
  return (
    <Message title="Page not found (404)" text="This page does not exist. Check the address, or start from the home page.">
      <Link href="/" className="btn-primary">
        Go to the home page
      </Link>
    </Message>
  );
}
