A language model that does not fit in GPU memory does not run, however fast the GPU is. So before comparing GPUs on speed, check whether your model fits at all. At inference time, three things share the memory: the model's weights, the KV cache, and the headroom the software needs.

You can estimate all three with arithmetic you can do on paper.

## Weights: parameters times bytes

Every parameter is stored as a number, and the precision decides how many bytes that number takes. Multiply the parameter count by the bytes per parameter and you have the size of the weights.

| Precision | Bytes per parameter | 8B model | 70B model |
| --- | --- | --- | --- |
| FP32 | 4 | 32 GB | 280 GB |
| FP16 / BF16 | 2 | 16 GB | 140 GB |
| FP8 / INT8 | 1 | 8 GB | 70 GB |
| INT4 | 0.5 | 4 GB | 35 GB |

Most models are served in FP16 or BF16, so a useful rule is **2 GB of weights for every billion parameters**. Quantized formats such as INT8 and INT4 shrink that, at some cost in output quality that you should measure on your own prompts before relying on it.

> Here GB means a billion bytes. Tools that report GiB (2^30 bytes) show numbers about 7% smaller.

## KV cache: the part that grows

While a model generates text, it keeps the attention keys and values for every token so far, so it does not recompute them for each new token. That store is the KV cache, and it grows with every token of context and every request served at the same time.

The size per token comes from the model's architecture:

```text
KV cache per token = 2 × layers × KV heads × head dimension × bytes per value
```

The 2 is one key and one value. The other numbers are in the model's config file (`num_hidden_layers`, `num_key_value_heads`, and the hidden size divided by `num_attention_heads`).

For Llama 3 8B (32 layers, 8 KV heads, head dimension 128) in FP16:

```text
2 × 32 × 8 × 128 × 2 bytes = 131,072 bytes ≈ 0.13 MB per token
```

That looks small until you multiply it out:

- One request with 8,192 tokens of context: about **1.07 GB**.
- Sixteen such requests at once: about **17 GB**, more than the weights themselves.

For Llama 3 70B (80 layers, 8 KV heads, head dimension 128) it is about 0.33 MB per token, or roughly **2.7 GB** for a single 8,192-token request.

This is why "will it fit?" has no single answer. It depends on how long your contexts are and how many requests you serve at once.

## Headroom: leave some memory free

The GPU also holds the runtime's own context, temporary buffers for activations, and memory lost to fragmentation. Inference servers usually take a fixed share of memory up front and fill the rest with KV cache. vLLM, for example, takes 90% by default (`gpu_memory_utilization`). Plan to keep roughly 10% of the card unused by weights and cache.

## Putting it together

Add the three:

```text
memory needed ≈ weights + (KV cache per token × context length × concurrent requests) + headroom
```

Two worked examples, in FP16:

- **An 8B model, 4 requests of 8,192 tokens:** 16 GB of weights plus about 4.3 GB of cache is about 20 GB. That fits on a 24 GB GPU, with little headroom to spare. At 16 concurrent requests, the total is about 33 GB, which needs a larger card or shorter contexts.
- **A 70B model:** 140 GB of weights alone leaves almost nothing for cache, even on a 141 GB GPU. The usual options are to quantize (about 70 GB in INT8, or 35 GB in INT4), or to split the model across several GPUs.

You can compare these totals with the GPU memory column on our [pricing page](/pricing).

## A short checklist

1. Find the parameter count and the precision you will serve in. Multiply.
2. Read the layer count, KV heads and head dimension from the config. Work out the KV cache per token.
3. Decide your longest context and your peak number of requests at the same time. Multiply.
4. Add about 10% headroom.
5. If the total is over the card, choose between a larger GPU, a quantized model, shorter contexts or fewer requests at once.

If you would rather work through it with someone, [talk to an engineer](/contact). Bring the model name, the context length and how many requests you expect at once.
