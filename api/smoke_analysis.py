"""Run explicitly with local Ollama. No Supabase writes."""
import asyncio
from analysis import Script, generate

examples = {
    "tamil": "அப்பா தினமும் இரண்டு டீ வாங்குவார். ஒரு நாள் அவரைப் பின்தொடர்ந்தேன். இரண்டாவது டீ எங்க தெருவைச் சுத்தம் செய்யும் அக்காவுக்கு. இன்னைக்கு நான் மூணு டீ வாங்கினேன்.",
    "tanglish": "Monday gym join pannen. Tuesday alarm adichappo snooze pannen. Wednesday trainer call pannaaru. Sir, gym enga irukkunu marandhuteengala?",
    "english": "I kept my first rejection letter. Yesterday I got my hundredth. This morning I framed them both. Between them went my first acceptance.",
}


async def main():
    for language, body in examples.items():
        result = await generate(Script(language=language, category="Storytelling", body=body))
        assert result.refinement.split() == body.split()
        print(language, result.hook, result.drop_off, result.refinement, flush=True)


if __name__ == "__main__":
    asyncio.run(main())
