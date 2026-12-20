import { ContactForm } from "@/components/public-forms";
import { Page, PageIntro } from "@/components/ui";
import { SOCIALS } from "@/lib/content";
import { getPageText, getSettings } from "@/lib/queries";

export const generateMetadata = () => getPageText("contact");

export default async function ContactPage() {
  const [settings, text] = await Promise.all([getSettings(), getPageText("contact")]);
  const socials = Object.entries(SOCIALS).filter(([key]) => settings[key as keyof typeof SOCIALS]);
  const aside = settings.email || socials.length > 0;
  return (
    <Page>
      <PageIntro title={text.title}>{text.description}</PageIntro>
      <div className={aside ? "columns" : "max-w-4xl"}>
        <div className="lift panel sm:p-8">
          <ContactForm />
        </div>
        {aside && (
          <aside className="lift grid gap-8">
            {settings.email && (
              <div>
                <h2 className="heading mb-1 text-lg">Email</h2>
                <a className="link break-all" href={`mailto:${settings.email}`}>
                  {settings.email}
                </a>
              </div>
            )}
            {socials.length > 0 && (
              <div>
                <h2 className="heading mb-1 text-lg">Elsewhere</h2>
                <ul>
                  {socials.map(([key, label]) => (
                    <li key={key}>
                      <a
                        className="link inline-flex min-h-11 items-center"
                        href={settings[key as keyof typeof SOCIALS]}
                        rel="noopener noreferrer"
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        )}
      </div>
    </Page>
  );
}
