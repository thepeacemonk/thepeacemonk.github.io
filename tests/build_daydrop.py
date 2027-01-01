"""Build the four Daydrop imports on macOS. Run from the repository root."""
import plistlib, re, subprocess, tempfile, uuid
from pathlib import Path

def uid():
    return str(uuid.uuid4()).upper()

slots = [(r'-(?:0[0-9]|1[0-5])$', '-08'), (r'-(?:1[6-9]|2[01])$', '-16'), ('-2[23]$', '-22')]

def build(auto, ext):
    actions, questions = [], []
    def add(kind, name='', **params):
        ident = uid()
        params['UUID'] = ident
        actions.append(dict(WFWorkflowActionIdentifier='is.workflow.actions.'+kind, WFWorkflowActionParameters=params))
        return dict(WFSerializationType='WFTextTokenAttachment', Value=dict(Type='ActionOutput', OutputUUID=ident, OutputName=name))
    def ask(key, prompt):
        questions.append(dict(ActionIndex=len(actions), Category='Parameter', ParameterKey=key, Text=prompt, DefaultValue=''))
    # Format Date and Replace Text accept text fields with embedded variables.
    # Bare WFTextTokenAttachment values leave those fields empty on iPhone.
    def text_field(value):
        return dict(WFSerializationType='WFTextTokenString',
                    Value=dict(string='\ufffc', attachmentsByRange={'{0, 1}':value}))
    stamp = add('format.date', 'Formatted Date', WFDate=text_field(dict(Type='CurrentDate')),
                WFDateFormatStyle='Custom', WFDateFormat='D-HH', WFDateFormatLocale='en_US_POSIX')
    for pattern, replacement in slots:
        stamp = add('text.replace','Updated Text',WFInput=text_field(stamp['Value']),WFReplaceTextFind=pattern,WFReplaceTextReplace=replacement,WFReplaceTextRegularExpression=True)
    fields = [stamp]
    if auto:
        appearance = add('getdevicedetails','Current Appearance',WFDeviceDetail='Current Appearance')
        appearance['Value']['Aggrandizements'] = [dict(Type='WFPropertyVariableAggrandizement', PropertyName='Dark Mode Is On')]
        group = uid()
        add('conditional', WFControlFlowMode=0, GroupingIdentifier=group, WFInput=dict(Type='Variable',Variable=appearance), WFCondition=4)
        add('gettext','Text',WFTextActionText='Dark')
        add('conditional', WFControlFlowMode=1, GroupingIdentifier=group)
        add('gettext','Text',WFTextActionText='Light')
        fields.insert(0,add('conditional','If Result', WFControlFlowMode=2, GroupingIdentifier=group))
    path = dict(WFSerializationType='WFTextTokenString', Value=dict(string='/'.join(['\ufffc']*len(fields))+'.'+ext, attachmentsByRange={'{%d, 1}'%(2*i):f['Value'] for i,f in enumerate(fields)}))
    ask('WFFile','On My iPhone → Daydrop-YYYY. Select the entire unzipped folder for your year.' + (' Choose the folder containing both Light and Dark.' if auto else ''))
    image = add('documentpicker.open','File',WFGetFilePath=path,WFFileErrorIfNotFound=True,WFShowFilePicker=False)
    ask('WFSelectedPoster','Choose an existing photo Lock Screen to update. Daydrop appears only after you run the shortcut. To keep your current photo, create a new photo Lock Screen in Settings first.')
    add('wallpaper.set', WFInput=image, WFWallpaperLocation=['Lock Screen'], WFWallpaperShowPreview=False, WFWallpaperSmartCrop=False)
    return dict(WFWorkflowName='Daydrop',WFWorkflowActions=actions,WFWorkflowImportQuestions=questions,WFWorkflowTypes=[],WFWorkflowInputContentItemClasses=[],WFWorkflowIcon=dict(WFWorkflowIconGlyphNumber=59511,WFWorkflowIconStartColor=4251333119),WFWorkflowClientVersion='2600',WFWorkflowMinimumClientVersion=900)

if __name__ == '__main__':
    for day in range(1,367):
        for hour in range(24):
            value = f'{day}-{hour:02}'
            for pattern, replacement in slots:
                value = re.sub(pattern, replacement, value)
            assert value == f'{day}-' + ('08' if hour < 16 else '16' if hour < 22 else '22')
    with tempfile.TemporaryDirectory(dir='.') as tmp:
        for auto in (False, True):
            for ext in ('png','jpg'):
                source = Path(tmp)/'Daydrop.shortcut'
                source.write_bytes(plistlib.dumps(build(auto,ext),fmt=plistlib.FMT_BINARY))
                target = Path('daydrop/shortcuts')/('auto' if auto else 'single')/ext/'Daydrop.shortcut'
                target.parent.mkdir(exist_ok=True,parents=True)
                signed = Path(tmp)/target.parent.parent.name
                signed.mkdir(exist_ok=True)
                output = signed/(ext+'.shortcut')
                for attempt in range(4):
                    if subprocess.run(['shortcuts','sign','-m','anyone','-i',source,'-o',output]).returncode == 0:
                        break
                else:
                    raise RuntimeError(f'Could not sign {target}')
                target.write_bytes(output.read_bytes())
