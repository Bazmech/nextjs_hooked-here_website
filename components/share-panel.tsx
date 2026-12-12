import { ConfirmButton } from "@/components/confirm-button";
import { CopyLink } from "@/components/copy-link";
import { rotateShare } from "@/app/log/actions";

export function SharePanel({ url, logId }: { url: string; logId: string }) {
  return (
    <section className="panel">
      <h2>Share link</h2>
      <p>
        Hand this address to anyone. It opens the log even when the log is private. Rotating
        it makes the previous address stop working.
      </p>
      <div className="share-row">
        <code className="share-url">{url}</code>
        <CopyLink url={url} />
      </div>
      <form action={rotateShare}>
        <input type="hidden" name="logId" value={logId} />
        <ConfirmButton
          tone="quiet"
          title="Rotate the share link?"
          message="The current address will stop working."
          confirm="Rotate now"
        >
          Rotate link
        </ConfirmButton>
      </form>
    </section>
  );
}
