import { aboutData } from '@/data/portfolio';
import { Row, text } from '@/components/Section';

export default function About() {
    const { description, experiences, education } = aboutData;

    return (
        <div className="flex flex-col gap-9">
            <div className="flex flex-col gap-3.5">
                <h2 className={text.title}>About me</h2>
                <p className="text-[17px] leading-relaxed text-[#d5d9dc] text-pretty">{description}</p>
            </div>

            <div className="flex flex-col gap-3">
                <h3 className={text.label}>Work experience</h3>
                <div>
                    {experiences.map((exp, index) => (
                        <Row key={index} label={exp.date}>
                            <p className={text.heading}>{exp.title}</p>
                            <p className={text.meta}>{exp.company}</p>
                            <p className={text.body}>{exp.description}</p>
                        </Row>
                    ))}
                </div>
            </div>

            <div className="flex flex-col gap-3">
                <h3 className={text.label}>Education</h3>
                <div>
                    {education.map((edu, index) => (
                        <Row key={index} label={edu.date}>
                            <p className={text.heading}>{edu.degree}</p>
                            <p className={text.meta}>{edu.school}</p>
                        </Row>
                    ))}
                </div>
            </div>
        </div>
    );
}
