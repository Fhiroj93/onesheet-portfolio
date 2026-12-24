const Out = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

/** Three free ways to publish. Checked against the pages of each service in December 2026. */
export function PublishGuide() {
  return (
    <section className="guide" aria-labelledby="guide-title">
      <h3 id="guide-title">Put it on the internet for free</h3>
      <p className="help">Unpack the ZIP first. On Windows, right-click it and choose “Extract all”.</p>
      <details open>
        <summary>In one minute, to try it: Netlify Drop</summary>
        <ol>
          <li>
            Open <Out href="https://app.netlify.com/drop">app.netlify.com/drop</Out>.
          </li>
          <li>Drag the unpacked folder onto the page. Your site gets an address right away.</li>
          <li>Without an account it is online only for a short time. Claim it with a free account to keep it.</li>
          <li>For a new version, drag the new folder onto the “Deploys” page of your site.</li>
        </ol>
      </details>
      <details>
        <summary>To keep it, without a time limit: GitHub Pages</summary>
        <ol>
          <li>
            Sign in on GitHub and <Out href="https://github.com/new">make a new repository</Out>. Choose “Public”. If you call it <code>yourname.github.io</code>, that is also the address of your site.
          </li>
          <li>On the next page, choose “uploading an existing file”. Drag everything that is inside the folder into the window and press “Commit changes”.</li>
          <li>Open “Settings”, then “Pages”. Under “Source”, choose “Deploy from a branch”. Then choose “main” and “/ (root)”, and press “Save”.</li>
          <li>After about a minute, your address stands at the top of the same page.</li>
          <li>Do you use git? Then choose “GitHub Actions” as the source. The file for it is already in the folder.</li>
        </ol>
      </details>
      <details>
        <summary>Another easy one: Vercel Drop</summary>
        <ol>
          <li>
            Open <Out href="https://vercel.com/drop">vercel.com/drop</Out> and drop the ZIP or the folder.
          </li>
          <li>Without an account, the page counts down. Press “Claim Project” and sign up for free to keep your site.</li>
          <li>For a new version, drop the new folder onto your project in the dashboard.</li>
        </ol>
      </details>
    </section>
  );
}
