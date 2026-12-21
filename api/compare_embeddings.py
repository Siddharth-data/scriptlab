"""Small original Tanglish retrieval check. Each pair shares a topic but has a different payoff."""
from math import dist
import json
from urllib.request import Request, urlopen

# Reference, alternate spelling / phrasing, code-switched query
cases = [
    ("Gym join panni oru naal kooda pogala. Fees mattum regular.", "Jim ku kaasu kattitu pogave illa", "My only consistent workout is paying membership, daily thoongaren"),
    ("Gym la first day romba bayam. Ippo naan dhaan pudhu pasangalukku solli tharen.", "Jim poga bayandhen ippo mathavangaluku kathukudukkaren", "From nervous beginner to helping newbies, gym enna maathiduchu"),
    ("Amma saaptiya nu kekkuradhu dhaan avanga love language.", "Saaptiyaa nu kekradhe ammavoda paasam", "Mom never says I love you, soru saaptiya nu kepa"),
    ("Amma samayal madhiri varala. Kadaisila uppu poda marandhuten.", "Amma maari samaichen aana uppae podala", "Tried mom's recipe, salt mattum missing"),
    ("Salary vandha anikke EMI ellam eduthuchu. Balance zero.", "Sambalam vanthathum kadan kattiten micham illa", "Payday lasted five minutes, loan debit aachu"),
    ("Mudhal sambalathula appavukku watch vaangi kuduthen.", "First sambalathla appaku kadigaram vaangunen", "My first paycheck became a gift for dad, avar sirichaaru"),
    ("Interview la reject pannanga. Adutha vaati prepare panni select aanen.", "Velai kedaikala thirumba muyarchi panni jeyichen", "Got turned down, next round la offer vandhuchu"),
    ("Interview ku poren nu nenachen. Zoom la mic mute panni pesittu irundhen.", "Nerkanal la sathame pogala naan pesikite irunthen", "Recruiter couldn't hear me, audio off la irundhuchu"),
    ("Bus miss panniten. Adhanala pazhaya friend ah stop la sandhichen.", "Perundhu pochu aana palaya nanban paathen", "Missed my ride, unexpected reunion nadanthuchu"),
    ("Bus la purse tholachiten. Conductor veedu thedi vandhu kuduthaaru.", "Pasula panappai vitten nadathunar thirupi thantharu", "Left my wallet on public transport, staff thiruppi kuduthanga"),
    ("Phone ah thedi veedu fulla alanjitten. Kaiyila dhaan irundhuchu.", "Mobile enga nu thedunen en kayile irunthuthu", "Searching for my missing phone while holding it, semma comedy"),
    ("Phone ah switch off pannadhum veetla ellarum pesa aarambichom.", "Mobile anaichadhum kudumbathoda pesinom", "No screens at dinner, finally family kooda time spend pannom"),
]


def compare(model):
    texts = [text for row in cases for text in row]
    vectors = []
    for i in range(0, len(texts), 4):
        data = json.dumps({"model": model, "input": texts[i:i+4]}).encode()
        req = Request("http://127.0.0.1:11434/api/embed", data, {"Content-Type":"application/json"})
        with urlopen(req, timeout=20) as response:
            vectors.extend(json.load(response)["embeddings"])
    assert len(vectors) == len(texts)
    print(model, len(vectors[0]), "dimensions")
    # Ollama returns unit vectors, so Euclidean and cosine rankings agree.
    for offset, label in [(1, "spelling/paraphrase"), (2, "code-switch")]:
        ranks = []
        for expected, query in enumerate(vectors[offset::3]):
            order = sorted(range(len(cases)), key=lambda i: dist(query, vectors[i*3]))
            ranks.append(order.index(expected) + 1)
        print(label, "top1", ranks.count(1), "top3", sum(r <= 3 for r in ranks), "ranks", ranks)


if __name__ == "__main__":
    for name in ["qwen3-embedding:0.6b", "embeddinggemma:300m"]:
        compare(name)
