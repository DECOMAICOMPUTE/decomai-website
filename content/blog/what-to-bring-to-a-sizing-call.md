Choosing a GPU machine is easier when you start from the workload instead of a list of instance types. A short conversation with an engineer can get you to the right machine, but it goes fastest when you have answers to a handful of questions.

You do not need all of them. If you are unsure about some, that is part of what the conversation is for.

## The workload

- **What are you running?** Serving a model, fine-tuning one, training from scratch, or a pipeline of several models, such as speech to text, then a language model, then text to speech.
- **Which model, and how big?** The name and parameter count, or the architecture if it is your own.
- **What precision?** FP16 or BF16, or a quantized format such as INT8 or INT4.
- **How long do you need it?** A few hours for an experiment, a few days for a training run, or ongoing for a service.

## GPU

- **How fast does it need to be?** For serving: tokens per second, or requests per second at peak. For training: how long you can wait for a run to finish.
- **Is there a latency budget?** Real-time work such as voice has to answer in a fraction of a second. Batch work usually does not.

## Memory

- **Longest context or input:** tokens for language models; resolution and batch size for images and video.
- **Requests at once:** how many you expect at peak. Together with context length, this decides the size of the KV cache. See [How much GPU memory does your model need?](/blog/gpu-memory-for-llm-inference)
- **Fine-tuning method,** if training: full fine-tuning, LoRA or QLoRA. The difference in memory is large. See [Why fine-tuning needs far more memory than inference](/blog/memory-for-fine-tuning).

## Storage

- **How large are the weights and datasets?**
- **Where do they live now,** and how will they be brought to the machine?
- **How many checkpoints do you keep,** and how large is each one?

## Network

- **Where are your users or data sources?** Each network hop adds delay, and for live audio and video that delay is easy to notice.
- **How much data moves in and out,** and how often?

## Your software

- **What do you run on it?** For example PyTorch, vLLM or your own code, with the CUDA version it expects.
- **How do you deploy?** Containers, scripts, or something else. On DECOM AI you run your own software on the machine.

## How to start

The [contact form](/contact) asks for your name, work email, company and GPU requirements. Paste in whatever you have from the lists above. If you already know which GPU you want, the **Request this GPU** button on the [pricing page](/pricing) fills it in for you.
