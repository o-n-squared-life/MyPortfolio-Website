import { getCollection } from 'astro:content';

export interface AggregateStats {
    projects: number;
    skills: number;
    experiences: number;
    education: number;
    certifications: number;
}

export async function getAggregateStats(): Promise<AggregateStats> {
    const [projects, skills, experiences, education, certifications] = await Promise.all([
        getCollection('projects'),
        getCollection('skills'),
        getCollection('experiences'),
        getCollection('education'),
        getCollection('certifications'),
    ]);
    return {
        projects: projects.length,
        skills: skills.length,
        experiences: experiences.length,
        education: education.length,
        certifications: certifications.length,
    };
}
