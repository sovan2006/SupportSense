import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowDown, ArrowRight, BrainCircuit, Database, ExternalLink, GitBranch, GitFork, Layers3, Network, Sparkles } from 'lucide-react'
import { examples, reference, repository, streamlit } from './data'
import { Card, CardTitle, Connection, Metric, NeuralArt, PageHeading, primary, secondary } from './ui'
import { useWorkspace } from './workspace'
import Chart from './charts'

const ann = [
  ['Embedding', '128 dimensions', 'Maps each token ID to a learned 128-dimensional vector.'],
  ['GlobalAveragePooling1D', 'Average pooling', 'Averages token embeddings across the sequence dimension.'],
  ['Dense', '128 units · ReLU', 'Learns nonlinear features from the sequence representation.'],
  ['Dropout', 'Rate 0.4', 'Regularizes training by dropping activations. Inactive during inference.'],
  ['Dense', '64 units · ReLU', 'Projects features into a smaller representation before classification.'],
  ['Dropout', 'Rate 0.3', 'Applies regularization during training only.'],
  ['Dense', '27 units · softmax', 'Maps scores to probabilities across the supported intent classes.'],
]
const lstm = ann.map((layer, index) => index === 1 ? ['LSTM', '128 units', 'Processes token embeddings recurrently and returns a sequence representation.'] : layer)

export function Architecture() {
  const { model, ready } = useWorkspace()
  const [selected, setSelected] = useState(0)
  const [alternative, setAlternative] = useState(false)
  const info = ready ? model.data : undefined
  const definitions = alternative ? lstm : ann
  const layers = alternative || !info ? definitions.map(([type, config, description]) => ({ type, config, description, parameters: undefined, output: undefined })) :
    info.layers.map(({ type, configuration, output_shape, parameters }, index) => ({
      type, config: Object.entries(configuration).map(([key, value]) => `${key.replaceAll('_', ' ')}: ${value}`).join(' · ') || 'No tunable configuration',
      description: definitions[index]?.[2] ?? 'Configuration read from the deployed model.',
      output: output_shape.map(value => value ?? 'batch').join(' × '), parameters,
    }))
  const layer = layers[selected] ?? layers[0]
  return <>
    <PageHeading title="Model Architecture" description="Inspect the selected ANN and the notebook’s experimental LSTM. The network artwork is conceptual, not measured neural activity." aside={<Connection />} />
    <div className="flex flex-wrap gap-2"><button className={alternative ? secondary : primary} aria-pressed={!alternative} onClick={() => { setAlternative(false); setSelected(0) }}>Selected ANN</button><button className={alternative ? primary : secondary} aria-pressed={alternative} onClick={() => { setAlternative(true); setSelected(0) }}>Experimental LSTM</button></div>
    <div className="grid gap-4 xl:grid-cols-2">
      <Card className="p-5">
        <CardTitle title="Layer graph" description={alternative ? 'Training notebook configuration' : info ? 'Loaded Keras model configuration' : 'Saved artifact reference · runtime unavailable'} icon={Network} />
        <ol className="mt-4 flex flex-col items-center gap-1">
          <li className="w-full rounded-xl border border-blue-100 bg-ice px-3 py-2.5 font-semibold text-secondary">Input sequence · {(!alternative && info?.max_sequence_length) || reference.length} tokens</li>
          {layers.map((item, index) => <li className="flex w-full flex-col items-center gap-1" key={`${item.type}-${index}`}><ArrowDown size={14} className="text-primary" /><button onClick={() => setSelected(index)} aria-pressed={selected === index} title={item.description} className={`flex min-h-11 w-full flex-wrap items-center justify-between gap-x-2 rounded-xl border px-3 py-2 text-left ${selected === index ? 'border-accent bg-ice text-secondary' : 'border-line bg-white hover:border-accent'}`}><span className="font-semibold break-all">{item.type}</span><span className="text-muted">{item.config}</span></button></li>)}
        </ol>
      </Card>
      <div className="space-y-4">
        <Card className="p-5"><CardTitle title={layer.type} description={layer.config} icon={Layers3} /><p className="mt-3 leading-relaxed text-muted">{layer.description}</p>{layer.output && <p className="mt-3 text-secondary">Output shape: {layer.output} · {layer.parameters?.toLocaleString()} parameters</p>}<NeuralArt className="mt-3 w-full" /></Card>
        {!alternative && <Card className="p-5"><CardTitle title="Artifact metadata" description={info ? 'Retrieved from the loaded model' : 'Runtime metadata requires a connected API.'} icon={Database} /><dl className="mt-3 divide-y divide-line">
          {[
            ['Model file', info?.file ?? 'SupportSense_best_model.keras'], ['Model file size', info ? `${(info.file_size_bytes / 1048576).toFixed(2)} MiB` : '—'], ['Parameters', info?.parameter_count.toLocaleString() ?? '—'],
            ['Input shape', info?.input_shape.map(x => x ?? 'batch').join(' × ') ?? 'batch × 30'], ['Output shape', info?.output_shape.map(x => x ?? 'batch').join(' × ') ?? 'batch × 27'],
            ['Vocabulary limit', (info?.vocabulary_limit ?? reference.vocabulary).toLocaleString()], ['Learned words', info?.vocabulary_size.toLocaleString() ?? '—'], ['Out-of-vocabulary token', info?.oov_token ?? '—'],
          ].map(([name, value]) => <div key={name} className="flex flex-wrap justify-between gap-2 py-2"><dt className="text-muted">{name}</dt><dd className="font-semibold break-all">{value}</dd></div>)}
        </dl></Card>}
      </div>
    </div>
  </>
}

const experiments = [
  { name: 'ANN', status: 'Selected for inference', method: 'Global average pooling', compute: 'Pools embeddings without recurrent state.', train: '99.80%', validation: '99.40%', test: '99.50%', trainLoss: '0.0098', validationLoss: '0.0211', testLoss: '0.0160', trainCurve: [99.65,99.73,99.65,99.61,99.80], validationCurve: [99.32,99.46,99.43,99.38,99.40] },
  { name: 'LSTM', status: 'Experimental alternative', method: '128-unit recurrent layer', compute: 'Processes sequence steps with recurrent state.', train: '99.46%', validation: '98.67%', test: '98.57%', trainLoss: '0.0271', validationLoss: '0.0827', testLoss: '0.0896', trainCurve: [9.45,28.84,46.52,60.85,75.53,88.54,94.72,97.21,98.44,98.84,98.5,98.33,99.21,99.46], validationCurve: [21.24,44.60,55.88,70.65,84.94,92.29,94.07,98.02,98.10,98.24,98.75,98.30,98.55,98.67] },
]
export function Comparison() {
  return <>
    <PageHeading title="Model Comparison" description="Results from the saved notebook experiment, not live prediction quality. Training and validation metrics reflect the last logged epoch; test metrics come from the evaluation cells." aside={<a className={secondary} href={`${repository}/blob/master/SupportSense_Neural_Network.ipynb`} target="_blank" rel="noreferrer">Source notebook <ExternalLink size={16} /></a>} />
    <div className="grid gap-4 lg:grid-cols-2">{experiments.map(model => <Card className="p-5" key={model.name}>
      <CardTitle title={model.name} description={model.status} icon={model.name === 'ANN' ? BrainCircuit : GitBranch} />
      <p className="mt-4 text-muted">{model.method}. {model.compute} Both models use 128-dimensional embeddings, dense layers of 128 and 64 units, and dropout of 0.4 and 0.3.</p>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{[
        ['Training accuracy', model.train], ['Validation accuracy', model.validation], ['Test accuracy', model.test],
        ['Training loss', model.trainLoss], ['Validation loss', model.validationLoss], ['Test loss', model.testLoss], ['Training duration', 'Not available'],
      ].map(([label, value]) => <div key={label} className="rounded-xl border border-blue-100 bg-ice p-2.5"><dt className="text-muted">{label}</dt><dd className="mt-1 font-semibold tabular-nums">{value}</dd></div>)}</dl>
      <h3 className="mt-5 font-bold">Training accuracy by logged epoch (%)</h3>
      <Chart type="area" metric="Accuracy (%)" label={`${model.name} training accuracy by epoch`} values={Object.fromEntries(model.trainCurve.map((value, i) => [`Epoch ${i + 1}`, value]))} />
      <h3 className="mt-4 font-bold">Validation accuracy by logged epoch (%)</h3>
      <Chart type="area" metric="Accuracy (%)" label={`${model.name} validation accuracy by epoch`} values={Object.fromEntries(model.validationCurve.map((value, i) => [`Epoch ${i + 1}`, value]))} />
    </Card>)}</div>
    <Card className="p-5"><CardTitle title="Why ANN was selected" description="The notebook selected the ANN because it scored higher on its held-out test split. The split was drawn from the Bitext dataset and does not measure generalization to other support domains." icon={BrainCircuit} /></Card>
  </>
}
export function Landing() {
  return <>
    <section className="relative isolate flex min-h-[390px] items-center overflow-hidden rounded-[24px] border border-blue-200 bg-[image:var(--gradient-surface)] p-6 shadow-glass sm:p-10">
      <NeuralArt className="pointer-events-none absolute right-[-3%] bottom-0 -z-10 hidden h-full w-[55%] sm:block" />
      <div className="sm:max-w-[54%]"><p className="mb-3 font-mono text-xs font-semibold tracking-widest text-primary uppercase">Customer Support Intelligence</p><h1 className="text-4xl leading-[1.05] font-bold tracking-[-.06em] md:text-5xl xl:text-6xl">Understand Every Customer Query <span className="text-primary">with AI.</span></h1>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">SupportSense AI uses neural networks and Natural Language Processing to automatically classify customer support queries into meaningful intents.</p>
        <div className="mt-6 flex flex-wrap gap-2"><Link className={primary} to="/playground"><Sparkles size={17} /> Launch AI Playground</Link><a className={secondary} href={repository} target="_blank" rel="noreferrer"><GitFork size={17} /> Explore GitHub</a></div>
      </div>
    </section>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Database} label="Dataset samples" value="26,872" detail="Original Bitext reference CSV" />
      <Metric icon={Layers3} label="Vocabulary limit" value="10,000" detail="Tokenizer setting" />
      <Metric icon={Network} label="Sequence length" value="30" detail="Maximum input tokens" />
      <Metric icon={BrainCircuit} label="Selected ANN" value="128" detail="Embedding dimensions" />
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-5"><CardTitle title="How SupportSense works" description="Tokenize a query, post-pad or truncate to 30 tokens, then use the original TensorFlow ANN and label encoder to predict an intent." icon={Sparkles} /><div className="mt-4 flex flex-wrap gap-2"><Link className={secondary} to="/architecture">NLP pipeline <ArrowRight size={16} /></Link><Link className={secondary} to="/comparison">ANN vs. LSTM <ArrowRight size={16} /></Link></div></Card>
      <Card className="p-5"><CardTitle title="Try an example" description="Send a Streamlit example to the Playground for live inference." icon={BrainCircuit} /><div className="mt-4 flex flex-wrap gap-2">{examples.map(query => <Link key={query} className={secondary} to="/playground" state={{ query }}>{query}</Link>)}</div></Card>
      <Card className="p-5"><CardTitle title="Reference dataset" description="Explore real Bitext instruction, intent, category, and reference response records." icon={Database} /><Link className={`${secondary} mt-4`} to="/dataset">Dataset Explorer <ArrowRight size={16}/></Link></Card>
      <Card className="p-5"><CardTitle title="Built by Sovan Barik" description="TensorFlow, FastAPI, React, TypeScript, and Vite." icon={GitFork} /><div className="mt-4 flex flex-wrap gap-2"><Link className={secondary} to="/about">About the project</Link><a href={streamlit} className={secondary} target="_blank" rel="noreferrer">Original Streamlit demo <ExternalLink size={16} /></a></div></Card>
    </div>
  </>
}
export function About() {
  return <>
    <PageHeading title="About SupportSense" description="An intent classification project by Sovan Barik, powered by the original trained TensorFlow model." />
    <Card className="p-5"><CardTitle title="Project background" description="The original notebook compares an ANN with an experimental LSTM using the Bitext customer support dataset. The selected ANN and its tokenizer, encoder, and configuration are reused unchanged." icon={BrainCircuit} /><div className="mt-4 flex flex-wrap gap-2">
      <a href={repository} className={secondary} target="_blank" rel="noreferrer"><GitFork size={16} /> GitHub repository</a><a href={streamlit} className={secondary} target="_blank" rel="noreferrer">Original Streamlit demo <ExternalLink size={16} /></a><Link to="/home" className={secondary}>Project website</Link>
    </div></Card>
    <Card className="p-5"><CardTitle title="What a result means" description="This is a closed-set intent classifier, not a chatbot. It always selects one learned class, even for out-of-domain input. A high softmax probability can still accompany a wrong answer." icon={Layers3} /></Card>
  </>
}
