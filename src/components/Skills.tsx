import { skillsData } from '@/data/portfolio';
import { Row, text } from '@/components/Section';

export default function Skills() {
    return (
        <div className="flex flex-col gap-5">
            <h2 className={text.title}>Technical skills</h2>
            <div>
                {skillsData.map((category, index) => (
                    <Row key={index} label={category.title}>
                        <div className="flex flex-wrap gap-2">
                            {category.skills.map((skill) => (
                                <span key={skill} className="px-3 py-[5px] rounded-full bg-white/10 text-sm leading-[1.4] text-[#e3e6e8]">
                                    {skill}
                                </span>
                            ))}
                        </div>
                    </Row>
                ))}
            </div>
        </div>
    );
}
