"""Check serialized shortcut inputs and paths against the Daydrop ZIP layout."""
import plistlib
import re
from build_daydrop import build

def check(auto, ext):
    workflow = plistlib.loads(plistlib.dumps(build(auto,ext),fmt=plistlib.FMT_BINARY))
    actions = workflow['WFWorkflowActions']
    params = [action['WFWorkflowActionParameters'] for action in actions]
    def token(field):
        assert field['WFSerializationType'] == 'WFTextTokenString'
        assert field['Value']['string'] == '\ufffc'
        return field['Value']['attachmentsByRange']['{0, 1}']
    assert token(params[0]['WFDate']) == {'Type':'CurrentDate'}
    assert params[0]['WFDateFormat'] == 'D-HH'
    for i in range(1,4):
        assert token(params[i]['WFInput'])['OutputUUID'] == params[i-1]['UUID']
        assert params[i]['WFReplaceTextRegularExpression']
    folder, poster = workflow['WFWorkflowImportQuestions']
    assert params[folder['ActionIndex']] == params[-2]
    assert params[poster['ActionIndex']] == params[-1]
    assert params[-1]['WFInput']['Value']['OutputUUID'] == params[-2]['UUID']
    path = params[-2]['WFGetFilePath']['Value']
    for day in range(1,367):
        for hour in range(24):
            values = {params[0]['UUID']:f'{day}-{hour:02}'}
            for action in params[1:4]:
                source = values[token(action['WFInput'])['OutputUUID']]
                values[action['UUID']] = re.sub(action['WFReplaceTextFind'],action['WFReplaceTextReplace'],source)
            for mode in (['Dark','Light'] if auto else ['']):
                if auto:
                    values[params[-3]['UUID']] = mode
                parts = list(path['string'])
                for pos,ch in enumerate(parts):
                    if ch == '\ufffc':
                        parts[pos] = values[path['attachmentsByRange']['{%d, 1}'%pos]['OutputUUID']]
                slot = '08' if hour < 16 else '16' if hour < 22 else '22'
                assert ''.join(parts) == (mode+'/' if auto else '')+f'{day}-{slot}.{ext}'

def test_paths():
    for auto in (True,False):
        for ext in ('png','jpg'):
            check(auto,ext)

if __name__ == '__main__':
    test_paths()
