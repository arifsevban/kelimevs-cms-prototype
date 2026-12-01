# KelimeVS Soru ve Cevap Kuralları

## Oyun mantığı
- Her soru bir "listele" sorusudur: oyuncu doğru cevapları tek tek yazar, her doğru cevap puan kazandırır.
- acceptable_answers içindeki her ANAHTAR ayrı bir puanlanan hedeftir. Anahtarın altındaki liste, aynı hedefin kabul edilen yazımlarıdır (alias).
- Aynı şeyi anlatan iki farklı anahtar çift puan verir: YASAK. Eşanlamlıları ve yazım varyantlarını tek anahtarın alias'ı yap.
- Eşleşme normalize edilmiş tam eşitliktir: İ→i, I→ı, küçük harf, çğıöşüâîû→cgiosuaiu, [a-z0-9 +#] dışı boşluk, ardışık boşluk teke iner. Yani "Şükrü" ile "sukru" aynıdır, alias olarak ikisini yazmaya gerek yok.
- Yazım hatalı tahminler kabul edilmez; yakın hata sadece ipucu verir. Bu yüzden cevaplar doğru yazımla yazılmalı.

## Soru yazımı
- Soru, doğru cevapların net bir ölçütü olan bir liste olmalı. "En iyi", "en güzel" gibi öznel ölçüt YASAK. Güncelliğe göre değişen sorulardan (örneğin "şu an lig lideri") kaçın; kaçınılamıyorsa soruya yıl/sezon ekle.
- Cevap sayısı: her soruda en az 15, tercihen 25-60 farklı doğru anahtar. Çok bilinen cevapları ve orta bilinen cevapları karıştır.
- Soru metni kısa, tek cümle, Türkçe. Kategori mevcut cms_categories anahtarlarından biri olmalı.
- Metinde "bot", "yapay zeka", "alıştırma maçı" ifadeleri geçmez.

## Cevap anahtarı yazımı
- Anahtar: küçük harf, Türkçe karakterli doğru yazım, tek boşluk.
- Anahtar adında . $ # [ ] / karakteri YASAK (Firebase). "C#" gibi: anahtar "c sharp", alias "c#".
- Her alias listesi anahtarın kendisini de içerir (araç otomatik ekler ama sen de yaz).
- Yaygın kısaltma, soyadı/ad sırası, "the", tire ve boşluk varyantları alias'tır, ayrı anahtar değildir.
- Emin olmadığın bir cevabı ekleme. Yanlış cevap eklemekten eksik bırakmak iyidir.

## Yasaklar
- Başka bir sorunun cevap kümesini kopyalama. Mevcut havuzda zaten olan soruları yeniden üretme.
- Kişi, kurum veya marka hakkında hakaret, siyasi propaganda, cinsel veya şiddet içerikli madde.
- Doğrulanamayan, uydurma veya şüpheli madde.
