"""Typed data models for the portfolio profile."""
from pydantic import BaseModel


class Contact(BaseModel):
    email: str
    linkedin: str
    github: str
    leetcode: str | None = None


class Education(BaseModel):
    degree: str
    institution: str
    cgpa: str
    years: str


class Skills(BaseModel):
    languages: list[str]
    frameworks: list[str]
    tools: list[str]
    concepts: list[str]


class Project(BaseModel):
    id: str
    name: str
    description: str
    tech_stack: list[str]
    highlights: list[str]
    challenges: str
    outcomes: str
    github_url: str
    live_url: str | None


class Experience(BaseModel):
    role: str
    company: str
    duration: str
    achievements: list[str]


class Profile(BaseModel):
    name: str
    headline: str
    summary: str
    location: str
    last_updated: str
    resume_url: str
    contact: Contact
    education: list[Education]
    skills: Skills
    projects: list[Project]
    experience: list[Experience]
    certifications: list[str]
    achievements: list[str]
    unknown_topics: list[str]


class PublicProfile(BaseModel):
    """Fields suitable for the public profile endpoint; omits AI-only guidance."""
    name: str
    headline: str
    summary: str
    location: str
    last_updated: str
    resume_url: str
    contact: Contact
    education: list[Education]
    skills: Skills
    projects: list[Project]
    experience: list[Experience]
    certifications: list[str]
    achievements: list[str]
