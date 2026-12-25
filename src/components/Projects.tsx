import { Github } from 'lucide-react';

import { projectsData } from '@/data/portfolio';
import { Row, text } from '@/components/Section';

export default function Projects() {
    return (
        <div className="flex flex-col gap-5">
            <h2 className={text.title}>Projects &amp; competition</h2>
            <div>
                {projectsData.map((project, index) => (
                    <Row key={index} label={project.category}>
                        <div className="flex items-start justify-between gap-3">
                            <h3 className={`${text.heading} text-[19px]`}>{project.title}</h3>
                            {/* "#" marks a project without a public repository yet */}
                            {project.link !== '#' && (
                                <a
                                    href={project.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`${project.title} on GitHub`}
                                    className="size-11 -my-2.5 flex items-center justify-center shrink-0 rounded-xl text-body hover:bg-white/10 hover:text-white transition-colors"
                                >
                                    <Github size={18} aria-hidden="true" />
                                </a>
                            )}
                        </div>
                        <p className={text.body}>{project.description}</p>
                        <p className={text.meta}>{project.tags.join(' / ')}</p>
                    </Row>
                ))}
            </div>
        </div>
    );
}
