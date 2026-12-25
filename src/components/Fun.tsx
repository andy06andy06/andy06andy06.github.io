import Image from 'next/image';

import { funData } from '@/data/portfolio';
import { text } from '@/components/Section';

export default function Fun() {
    const { intro, interests } = funData;

    return (
        <div className="flex flex-col gap-[22px]">
            <div className="flex flex-col gap-2.5">
                <h2 className={text.title}>Off the clock</h2>
                <p className={text.body}>{intro}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-[18px] gap-y-[22px]">
                {interests.map((interest, index) => (
                    <div key={index} className="flex flex-col gap-2.5 first:md:col-span-3">
                        <div className={`relative overflow-hidden rounded-[14px] bg-white/10 ${index === 0 ? 'aspect-[16/7]' : 'aspect-[4/3]'}`}>
                            {interest.image && (
                                <Image src={interest.image} alt={interest.name} fill draggable={false} className="object-cover" />
                            )}
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <h3 className={text.heading}>{interest.name}</h3>
                            <p className={text.meta}>{interest.description}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
