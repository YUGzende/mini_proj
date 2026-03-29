import sys
import json
import os


try:
    import pdfplumber
    HAS_PDF = True
except ImportError:
    HAS_PDF = False

try:
    from docx import Document
    HAS_DOCX = True
except ImportError:
    HAS_DOCX = False


ROLE_KEYWORDS = {
    "frontend developer": {
        "skills": ["html", "css", "javascript", "react", "vue", "angular", "typescript",
                   "sass", "webpack", "git", "responsive design", "bootstrap", "tailwind",
                   "rest api", "ajax", "figma", "accessibility", "redux"]
    },
    "backend developer": {
        "skills": ["node.js", "python", "java", "express", "django", "flask", "spring",
                   "sql", "mysql", "postgresql", "mongodb", "rest api", "graphql",
                   "docker", "git", "redis", "linux", "authentication", "jwt"]
    },
    "data scientist": {
        "skills": ["python", "r", "machine learning", "deep learning", "pandas", "numpy",
                   "scikit-learn", "tensorflow", "pytorch", "sql", "statistics",
                   "data visualization", "matplotlib", "jupyter", "nlp", "git", "tableau"]
    },
    "devops engineer": {
        "skills": ["docker", "kubernetes", "aws", "azure", "gcp", "linux", "bash",
                   "ci/cd", "jenkins", "git", "terraform", "ansible", "monitoring",
                   "nginx", "prometheus", "grafana", "python", "networking"]
    },
    "full stack developer": {
        "skills": ["html", "css", "javascript", "react", "node.js", "express", "sql",
                   "mongodb", "git", "rest api", "typescript", "docker", "linux",
                   "authentication", "jwt", "vue", "python"]
    },
    "mobile developer": {
        "skills": ["react native", "flutter", "swift", "kotlin", "java", "android",
                   "ios", "xcode", "git", "rest api", "firebase", "sqlite",
                   "typescript", "javascript", "ui design"]
    }
}

def extract_text(filepath):
    ext = os.path.splitext(filepath)[1].lower()
    text = ""

    if ext == ".pdf":
        if not HAS_PDF:
            return "ERROR: pdfplumber not installed. Run: pip install pdfplumber"
        with pdfplumber.open(filepath) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + " "

    elif ext == ".docx":
        if not HAS_DOCX:
            return "ERROR: python-docx not installed. Run: pip install python-docx"
        doc = Document(filepath)
        for para in doc.paragraphs:
            text += para.text + " "

    else:
        return "ERROR: Unsupported file type"

    return text.lower()

def analyze(filepath, role):
    role = role.lower().strip()
    
    if role not in ROLE_KEYWORDS:
        available = list(ROLE_KEYWORDS.keys())
        return {
            "score": 0,
            "matched_skills": [],
            "missing_skills": [],
            "recommendations": [f"Unknown role. Available roles: {', '.join(available)}"]
        }

    text = extract_text(filepath)

    if text.startswith("ERROR:"):
        return {
            "score": 0,
            "matched_skills": [],
            "missing_skills": [],
            "recommendations": [text]
        }

    all_skills = ROLE_KEYWORDS[role]["skills"]
    matched = [skill for skill in all_skills if skill in text]
    missing = [skill for skill in all_skills if skill not in text]

    score = round((len(matched) / len(all_skills)) * 100) if all_skills else 0

    
    recommendations = []
    if score >= 80:
        recommendations.append("Excellent match! Your resume is well-suited for this role.")
    elif score >= 50:
        recommendations.append("Good match. Consider adding the missing skills to strengthen your resume.")
    else:
        recommendations.append("Low match. Focus on learning and adding the missing skills.")

    if missing:
        recommendations.append(f"Consider adding these skills: {', '.join(missing[:5])}.")
    
    recommendations.append("Quantify your achievements with numbers and impact wherever possible.")
    recommendations.append("Tailor your resume summary/objective to match the specific job description.")

    return {
        "score": score,
        "matched_skills": matched,
        "missing_skills": missing,
        "recommendations": recommendations
    }

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: python analyze.py <filepath> <role>"}))
        sys.exit(1)

    filepath = sys.argv[1]
    role = sys.argv[2]

    result = analyze(filepath, role)
    print(json.dumps(result))
