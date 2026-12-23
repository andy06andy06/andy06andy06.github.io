import { contactData } from '@/data/portfolio';
import { text } from '@/components/Section';

export default function Contact() {
    const { message, contacts } = contactData;

    return (
        <div className="flex flex-col gap-3.5">
            <h2 className={text.title}>Contact</h2>
            <p className={text.body}>{message}</p>
            <div className="mt-1.5">
                {contacts.map((contact) => (
                    <div key={contact.label} className="flex flex-col gap-0.5 py-3 border-t border-line">
                        <span className={text.meta}>{contact.label}</span>
                        {contact.link ? (
                            <a
                                href={contact.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="self-start font-medium leading-[1.4] text-bright wrap-anywhere underline underline-offset-4 decoration-[#5b6268] hover:decoration-white hover:text-white"
                            >
                                {contact.value}
                            </a>
                        ) : (
                            <span className="font-medium leading-[1.4] text-bright">{contact.value}</span>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
