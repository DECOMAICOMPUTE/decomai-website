A model that serves comfortably on one GPU can run out of memory the moment you try to train it. Inference only needs the weights and a cache. Training also needs gradients, optimizer state and activations, and together they can take many times the space of the model itself.

## Where the memory goes in full fine-tuning

Full fine-tuning updates every parameter. With mixed-precision training and the Adam optimizer, the most common setup, each parameter carries:

| What | Precision | Bytes per parameter |
| --- | --- | --- |
| Weights | FP16 / BF16 | 2 |
| Gradients | FP16 / BF16 | 2 |
| Master copy of the weights | FP32 | 4 |
| Adam first moment | FP32 | 4 |
| Adam second moment | FP32 | 4 |
| **Total** | | **16** |

That is about **16 bytes per parameter** before counting activations, the figure given in Microsoft's ZeRO paper (Rajbhandari et al., 2019). For an 8B model, that is about 128 GB. For a 70B model, about 1.1 TB.

So fully fine-tuning even an 8B model does not fit on a single 80 GB or 96 GB GPU without help. The usual help is to shard the weights, gradients and optimizer state across several GPUs (ZeRO, or PyTorch FSDP), or to offload some of them to CPU memory, which is slower.

## Activations: the part that depends on you

Activations are the intermediate results each layer keeps for the backward pass. Their size grows with **batch size** and **sequence length**, not with the parameter count alone, which is why the same model can fit with short sequences and fail with long ones.

Two common ways to reduce them:

- **Gradient checkpointing:** keep only some activations and recompute the rest during the backward pass. It costs extra compute, often around a third more, and saves a large share of activation memory.
- **Smaller micro-batches with gradient accumulation:** process fewer examples at a time and add up the gradients over several steps. The effective batch size stays the same.

## LoRA: train a small part

LoRA (Hu et al., 2021) freezes the original weights and trains small low-rank matrices added to some layers. The frozen model needs no gradients and no optimizer state, so the 16 bytes per parameter apply only to the adapter, which is usually well under 1% of the model.

For an 8B model in BF16, memory is roughly the 16 GB of frozen weights, plus a small adapter with its optimizer state, plus activations. Depending on sequence length and batch size, that typically fits on a 24 GB to 32 GB GPU.

## QLoRA: shrink the frozen part too

QLoRA (Dettmers et al., 2023) goes one step further and stores the frozen base model in 4 bits, while training LoRA adapters on top. The paper reports fine-tuning a 65B model on a single 48 GB GPU. For an 8B model, the frozen weights drop to about 4 to 5 GB, leaving most of a 24 GB card for activations.

The trade-off is speed and, sometimes, some quality: the base weights are de-quantized on the fly, and 4-bit storage is an approximation. As with any quantization, evaluate the result on your own data.

## Storage matters for training too

Training writes checkpoints, and a full checkpoint with optimizer state is roughly the same 16 bytes per parameter, about 128 GB for an 8B model each time. LoRA checkpoints are tiny by comparison. Plan disk space for as many checkpoints as you want to keep, and for your dataset to load fast enough to keep the GPU busy.

## A rough guide

| Method | What needs memory | 8B model, roughly |
| --- | --- | --- |
| Inference, FP16 | Weights + KV cache | 16 GB + cache |
| LoRA, BF16 base | Frozen weights + adapter + activations | 16 GB + activations |
| QLoRA, 4-bit base | 4-bit weights + adapter + activations | 4–5 GB + activations |
| Full fine-tune, Adam | 16 bytes per parameter + activations | 128 GB + activations |

These are starting estimates, not guarantees. Activations, framework overhead and your sequence lengths can move them a lot. If you are planning a fine-tuning run, [talk to an engineer](/contact) with the model size, the method, your longest sequence and your dataset size, and size the machine from there.
