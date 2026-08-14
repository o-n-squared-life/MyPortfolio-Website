export const technoTypes = [
    'language',
    'framework',
    'library',
    'database',
    'development-tool',
    'devops',
    'CMS'
] as const;

const technoTypesLabels: Record<TechnoType, string> = {
    language: 'Language',
    framework: 'Framework',
    library: 'Library',
    database: 'Database',
    'development-tool': 'Development Tool',
    devops: 'DevOps',
    CMS: 'CMS',
};

export function getTechnoTypeLabel(type: TechnoType) {
    return technoTypesLabels[type];
}

type TechnoType = (typeof technoTypes)[number];

type Techno = {
    title: string;
    icon?: string;
    image?: string;
    type: TechnoType;
    url: string;
    iconName?: string;
};

export const projectTypes = [
    'featured',
    'game',
    'web',
    'scripting',
    'desktop',
] as const;

const projectTypesLabels: Record<ProjectType, string> = {
    featured: 'Featured',
    game: 'Game',
    web: 'Web',
    scripting: 'Script',
    desktop: 'Desktop',
};

export function getProjectTypeLabel(type: ProjectType) {
    return projectTypesLabels[type];
}

type ProjectType = (typeof projectTypes)[number];

type Project = {
    name: string;
    description: string;
    date: string;
    type: ProjectType[];
    technos: string[];
    link: string;
    repo_link: string;
};

export type Experience = {
    company: string;
    companyUrl: string;
    position: string;
    period: {
        start: string;
        end: string;
    };
    type: 'apprenticeship' | 'internship' | 'job';
    description: string[];
    technologies: string[];
};

export type { Project, ProjectType, Techno, TechnoType };
