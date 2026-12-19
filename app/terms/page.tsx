import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "Terms for using Hooked Here. Photographs stay owned by the person who created them. Uploads are fishing photographs, with no nudity or other material that is not the angling. Uploading gives permission for them to be shown on the site.",
};

export default function TermsPage() {
  return (
    <div className="page">
      <div className="section-head">
        <div>
          <p className="kicker">Using the site</p>
          <h1>Terms</h1>
        </div>
      </div>
      <article className="legal">
        <p>
          These terms apply when you use Hooked Here. Using the site means you agree to them.
        </p>

        <h2>Photographs and other material</h2>
        <p>
          A photograph, a title, a note, or anything else you add stays owned by the person who
          created it. Uploading does not hand that ownership to Hooked Here, or to anyone who later
          sees it here.
        </p>
        <p>By uploading something, you do two things:</p>
        <ul>
          <li>
            You confirm that you already have permission to put it on the site, because you created
            it or because the owner allowed you to.
          </li>
          <li>
            You give permission for it to be stored and shown on the site. That covers your log,
            anyone with a share link, and the public catch log if you mark the log public. For a
            photograph, it also covers a smaller copy for the page and, when the photograph
            contains a place, using that place as a pin.
          </li>
        </ul>
        <p>
          That permission lasts while the material is on Hooked Here. Delete the photograph or the
          log, and the permission ends with it. A public page or a share link someone has already
          opened can take a little time to drop out of view, and a copy someone else has already
          saved cannot be pulled back.
        </p>
        <p>
          Upload only what you have permission to show. A photograph of someone else’s catch is
          still theirs.
        </p>

        <h2>Fishing photographs only</h2>
        <p>
          Hooked Here is a catch log. A photograph should be of the fishing: the fish, the swim, the
          session, the tackle, or the water. A title or a note should be about that too.
        </p>
        <p>
          Nudity and sexual content are not allowed. Neither is a photograph, title, or note that
          has nothing to do with the fishing, or that is abusive, threatening, or hateful. Hooked
          Here may remove that material or the log, and may close the account.
        </p>

        <h2>Logs, public pages, and share links</h2>
        <p>
          A new log is private. It stays off the public catch log until you mark it public, and you
          can make it private again.
        </p>
        <p>
          Every log has a share link. Anyone with that link can open the log, whether it is public
          or private. Rotating the link retires the old address. A pin on a log shows that place to
          everyone who can open it, so leave a pin off if you do not want the swim shown.
        </p>

        <h2>Accounts</h2>
        <p>
          You need an account to open a log and add photographs. Keep the sign-in to yourself. You
          are responsible for what is added from your account.
        </p>
        <p>
          Signed-in anglers can submit a fishing place and choose its country from the list.
          Submissions are stored with the account that sent them and are reviewed before they
          appear. The place name, pin type, location, note, and website are shown on the country
          map once a submission is accepted. Submit only places you know, and do not submit
          abusive or misleading details.
        </p>

        <h2>Other people’s logs</h2>
        <p>
          You can read a public log, or a log you were given a link to. The photographs and notes
          stay with the people who created them. Do not copy them and pass them off as your own, and
          do not collect them off the site to republish.
        </p>

        <h2>Looking after the site</h2>
        <p>
          Do not upload anything unlawful, or use the site to harass someone, get into another
          person’s log, or interfere with the service. Hooked Here may remove a photograph or a log,
          or close an account, when these terms are broken.
        </p>
        <p>
          The site is offered as it stands. A log can fail to save, and the site can be offline.
          Keep your own copies of anything you care about. A log you own can be downloaded from its
          page.
        </p>

        <h2>Changes</h2>
        <p>
          These terms can be updated. The date below is the date of this version. If you keep using
          Hooked Here after an update, the new terms apply.
        </p>
        <p className="legal-updated">12 December 2026</p>
      </article>
    </div>
  );
}
